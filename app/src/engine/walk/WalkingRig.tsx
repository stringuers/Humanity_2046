import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { bindKeyboardInput } from './input'
import { createProximityTracker, type ProximityTarget } from './proximity'
import { advancePlayer, createPlayer, relocatePlayer } from './simulation'
import { firstObstruction, type WalkWorld } from './worldLayout'
import { walkingRuntimeStore, type WalkingRuntimeStore } from './runtimeStore'

export interface WalkingRigProps {
  world: WalkWorld
  avatarUrl: string
  targets?: readonly ProximityTarget[]
  paused?: boolean
  reducedMotion?: boolean
  /** Authored metres/second of the in-place Walk clip, from the character metadata. */
  nominalWalkSpeed?: number
  nominalRunSpeed?: number
  cameraDistance?: number
  initialYaw?: number
  initialPitch?: number
  runtime?: WalkingRuntimeStore
  onInteraction?: (id: string) => void
  onAssetError?: (error: Error) => void
  onReady?: () => void
}
interface FailureProps { children: ReactNode; onFailure: (error: Error) => void }
class RigFailureBoundary extends Component<FailureProps, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { this.props.onFailure(error instanceof Error ? error : new Error(String(error))) }
  render() { return this.state.failed ? null : this.props.children }
}
function LoadingRig({ runtime }: { runtime: WalkingRuntimeStore }) {
  useEffect(() => { runtime.setLoading('loading'); runtime.input.clear() }, [runtime])
  return null
}
const NO_TARGETS: readonly ProximityTarget[] = []
const clamp = THREE.MathUtils.clamp

/** Mount only in walking mode, with the legacy camera controller unmounted. */
export function WalkingRig(props: WalkingRigProps) {
  const runtime = props.runtime ?? walkingRuntimeStore
  const fail = (error: Error) => {
    runtime.input.clear(); runtime.setLoading('error', error.message)
    props.onAssetError?.(error)
  }
  return (
    <RigFailureBoundary key={`${props.world.id}:${props.avatarUrl}`} onFailure={fail}>
      <Suspense fallback={<LoadingRig runtime={runtime} />}>
        <ReadyWalkingRig {...props} runtime={runtime} />
      </Suspense>
    </RigFailureBoundary>
  )
}

function ReadyWalkingRig({
  world, avatarUrl, targets = NO_TARGETS, paused = false, reducedMotion = false,
  nominalWalkSpeed = 2.8, nominalRunSpeed = 4.8, cameraDistance = 4.5,
  initialYaw = 0, initialPitch = 0.26, runtime = walkingRuntimeStore, onInteraction, onReady,
}: WalkingRigProps) {
  const gltf = useGLTF(avatarUrl)
  const camera = useThree((state) => state.camera), gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const body = useRef<THREE.Group>(null)
  const readyCallback = useRef(onReady)
  useEffect(() => { readyCallback.current = onReady }, [onReady])
  const session = useMemo(() => {
    const player = createPlayer(world)
    player.facingYaw = initialYaw + Math.PI
    return { owner: Symbol('walking-rig'), player, tracker: createProximityTracker() }
  }, [world, initialYaw])
  const asset = useMemo(() => {
    if (![nominalWalkSpeed, nominalRunSpeed, cameraDistance, initialYaw, initialPitch].every(Number.isFinite)
      || nominalWalkSpeed <= 0 || nominalRunSpeed <= 0 || cameraDistance < 1 || cameraDistance > 10) throw new Error('Invalid walking rig configuration')
    const model = cloneSkeleton(gltf.scene)
    const skeletons = new Set<THREE.Skeleton>()
    model.traverse((object) => {
      if (object instanceof THREE.SkinnedMesh && object.skeleton.bones.length
        && object.geometry.getAttribute('skinIndex') && object.geometry.getAttribute('skinWeight')) {
        skeletons.add(object.skeleton); object.castShadow = true; object.receiveShadow = true
      }
    })
    if (!skeletons.size) throw new Error('The visitor asset must contain a genuinely skinned humanoid')
    const clip = (name: string) => gltf.animations.find((animation) => animation.name.toLowerCase() === name.toLowerCase() && animation.duration > 0 && animation.tracks.length > 0)
    const idle = clip('Idle'), walk = clip('Walk'), run = clip('Run')
    if (!idle || !walk) throw new Error('The visitor asset requires nonempty in-place Idle and Walk clips')
    const mixer = new THREE.AnimationMixer(model)
    return { model, skeletons, mixer, actions: { idle: mixer.clipAction(idle), walk: mixer.clipAction(walk), run: run ? mixer.clipAction(run) : null } }
  }, [gltf.scene, gltf.animations, nominalWalkSpeed, nominalRunSpeed, cameraDistance, initialYaw, initialPitch])
  const rig = useMemo(() => ({
    yaw: initialYaw, pitch: clamp(initialPitch, 0.1, 0.7), distance: cameraDistance, initialized: false,
    target: new THREE.Vector3(), desired: new THREE.Vector3(), candidate: new THREE.Vector3(),
    previousAction: null as THREE.AnimationAction | null,
  }), [cameraDistance, initialYaw, initialPitch])

  useEffect(() => {
    runtime.claim(session.owner)
    const oldPosition = camera.position.clone(), oldQuaternion = camera.quaternion.clone()
    runtime.setLoading('ready')
    runtime.publish(session.player, null, 0, true, true)
    rig.initialized = false
    asset.actions.idle.reset().play(); rig.previousAction = asset.actions.idle
    const removeKeyboard = bindKeyboardInput(runtime.input, window, document)
    readyCallback.current?.(); invalidate()
    return () => {
      removeKeyboard(); asset.mixer.stopAllAction(); asset.mixer.uncacheRoot(asset.model)
      asset.skeletons.forEach((skeleton) => skeleton.dispose())
      if (runtime.isOwner(session.owner)) { camera.position.copy(oldPosition); camera.quaternion.copy(oldQuaternion) }
      runtime.release(session.owner)
    }
  }, [asset, camera, invalidate, rig, runtime, session])

  useEffect(() => { runtime.input.suspend('menu', paused); return () => runtime.input.suspend('menu', false) }, [paused, runtime])

  useEffect(() => {
    const canvas = gl.domElement
    let pointer: number | null = null, x = 0, y = 0
    const oldTouchAction = canvas.style.touchAction
    canvas.style.touchAction = 'none'
    const down = (event: PointerEvent) => {
      if (pointer !== null || event.button !== 0 || runtime.input.getState().suspended) return
      pointer = event.pointerId; x = event.clientX; y = event.clientY
      canvas.setPointerCapture(pointer)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return
      runtime.input.addLook(event.clientX - x, event.clientY - y)
      x = event.clientX; y = event.clientY; invalidate()
    }
    const end = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      pointer = null
    }
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('lostpointercapture', end)
    return () => {
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', end); canvas.removeEventListener('pointercancel', end); canvas.removeEventListener('lostpointercapture', end)
      if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
      canvas.style.touchAction = oldTouchAction
    }
  }, [gl, invalidate, runtime])

  useFrame((state, frameDelta) => {
    if (!runtime.isOwner(session.owner) || !body.current) return
    const delta = Math.min(Math.max(frameDelta, 0), 0.1), input = runtime.input.consumeFrame()
    rig.yaw -= input.lookX * 0.003
    rig.yaw = Math.atan2(Math.sin(rig.yaw), Math.cos(rig.yaw))
    rig.pitch = clamp(rig.pitch + input.lookY * 0.0025, 0.1, 0.7)
    const relocation = runtime.consumeRelocation()
    const reset = input.resetRequested ? world.spawn : relocation
    if (reset && relocatePlayer(session.player, reset, world)) {
      runtime.input.clear(); session.tracker.clear(); rig.initialized = false
      input.right = 0; input.forward = 0
    }
    advancePlayer(session.player, { right: input.right, forward: input.forward, cameraYaw: rig.yaw, running: input.running && !!asset.actions.run, paused: paused || input.suspended }, delta, world)
    const player = session.player
    body.current.position.set(player.x, player.y, player.z)
    body.current.rotation.y = player.facingYaw
    const desiredAction = player.locomotion === 'idle' ? asset.actions.idle
      : player.locomotion === 'run' && asset.actions.run ? asset.actions.run : asset.actions.walk
    if (desiredAction !== rig.previousAction) {
      desiredAction.reset().setEffectiveWeight(1).play()
      if (rig.previousAction) desiredAction.crossFadeFrom(rig.previousAction, reducedMotion ? 0.12 : 0.24, false)
      rig.previousAction = desiredAction
    }
    asset.actions.walk.timeScale = clamp(player.speed / nominalWalkSpeed, 0.05, 3)
    if (asset.actions.run) asset.actions.run.timeScale = clamp(player.speed / nominalRunSpeed, 0.05, 3)
    asset.mixer.update(Math.min(delta, 0.05))

    // The actual player is the pivot; camera damping cannot drag this target through walls.
    rig.target.set(player.x, player.y + 1.3, player.z)
    const horizontal = Math.cos(rig.pitch) * cameraDistance
    rig.desired.set(rig.target.x + Math.sin(rig.yaw) * horizontal + Math.cos(rig.yaw) * 0.3,
      rig.target.y + Math.sin(rig.pitch) * cameraDistance,
      rig.target.z + Math.cos(rig.yaw) * horizontal - Math.sin(rig.yaw) * 0.3)
    const rayLength = rig.target.distanceTo(rig.desired)
    const hit = firstObstruction(rig.target, rig.desired, world.cameraObstacles, 0.18)
    const safeDistance = rayLength * (hit === null ? 1 : Math.max(0, hit - 0.08 / rayLength))
    // Contract immediately on obstruction; recover outward slowly to avoid popping.
    rig.distance = safeDistance < rig.distance ? safeDistance : THREE.MathUtils.lerp(rig.distance, safeDistance, reducedMotion ? 1 : 1 - Math.exp(-5 * delta))
    rig.desired.sub(rig.target).setLength(rig.distance).add(rig.target)
    if (!rig.initialized || reducedMotion) rig.candidate.copy(rig.desired)
    else rig.candidate.copy(camera.position).lerp(rig.desired, 1 - Math.exp(-12 * delta))
    // Recheck the damped candidate as well as the desired endpoint around corners.
    const candidateLength = rig.target.distanceTo(rig.candidate)
    const candidateHit = firstObstruction(rig.target, rig.candidate, world.cameraObstacles, 0.18)
    if (candidateHit !== null && candidateLength > 1e-6) rig.candidate.sub(rig.target).multiplyScalar(Math.max(0, candidateHit - 0.04 / candidateLength)).add(rig.target)
    camera.position.copy(rig.candidate)
    if (camera.position.distanceToSquared(rig.target) > 1e-8) camera.lookAt(rig.target)
    rig.initialized = true

    const nearbyId = session.tracker.update(player, targets)
    if (input.interactionRequested && !input.suspended && !paused) {
      const selected = session.tracker.select()
      if (selected) onInteraction?.(selected)
    }
    runtime.publish(player, nearbyId, state.clock.elapsedTime, paused || input.suspended)
    // The human's idle/walk clips remain live even if a surrounding Canvas used demand mode.
    invalidate()
  }, -1)

  return <group ref={body}><primitive object={asset.model} dispose={null} /></group>
}
