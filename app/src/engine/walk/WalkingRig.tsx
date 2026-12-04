import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { bindKeyboardInput } from './input'
import { createProximityTracker, type ProximityTarget } from './proximity'
import { advancePlayer, createPlayer, DEFAULT_CONTROLLER, relocatePlayer, type ControllerConfig } from './simulation'
import { firstObstruction, type Point2, type Point3, type WalkWorld } from './worldLayout'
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
  /** Overrides for the kinematic controller (speeds, acceleration, radius). */
  controller?: Partial<ControllerConfig>
  /** Inspection framing: camera eases to `eye` and looks at `target`; movement should be paused by the caller. */
  focus?: { target: Point3; eye: Point3 } | null
  /** A short tap/click on the floor (not a drag); world metres. Used for click-to-walk. */
  onFloorTap?: (point: Point2) => void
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
  controller, focus = null, onFloorTap,
}: WalkingRigProps) {
  const gltf = useGLTF(avatarUrl)
  const camera = useThree((state) => state.camera), gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const body = useRef<THREE.Group>(null)
  const readyCallback = useRef(onReady)
  useEffect(() => { readyCallback.current = onReady }, [onReady])
  const floorTap = useRef(onFloorTap)
  useEffect(() => { floorTap.current = onFloorTap }, [onFloorTap])
  const config = useMemo<ControllerConfig>(() => ({ ...DEFAULT_CONTROLLER, ...controller }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- value-compare the small config object
    [JSON.stringify(controller ?? {})])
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
    // The mixer is created in the lifecycle effect, so StrictMode/remounts never reuse an uncached mixer.
    return { model, skeletons, clips: { idle, walk, run } }
  }, [gltf.scene, gltf.animations, nominalWalkSpeed, nominalRunSpeed, cameraDistance, initialYaw, initialPitch])
  const rig = useMemo(() => ({
    yaw: initialYaw, pitch: clamp(initialPitch, 0.1, 0.7), distance: cameraDistance, initialized: false,
    target: new THREE.Vector3(), desired: new THREE.Vector3(), candidate: new THREE.Vector3(),
    previousAction: null as THREE.AnimationAction | null,
    look: new THREE.Vector3(), lookGoal: new THREE.Vector3(), route: null as Point2[] | null, idleLook: 0, stuck: 0,
    gait: 0, stride: 1,
    anim: null as null | { mixer: THREE.AnimationMixer; actions: { idle: THREE.AnimationAction; walk: THREE.AnimationAction; run: THREE.AnimationAction | null } },
  }), [cameraDistance, initialYaw, initialPitch])

  useEffect(() => {
    runtime.claim(session.owner)
    const oldPosition = camera.position.clone(), oldQuaternion = camera.quaternion.clone()
    runtime.setLoading('ready')
    runtime.publish(session.player, null, 0, true, true)
    rig.initialized = false
    const mixer = new THREE.AnimationMixer(asset.model)
    const actions = { idle: mixer.clipAction(asset.clips.idle), walk: mixer.clipAction(asset.clips.walk), run: asset.clips.run ? mixer.clipAction(asset.clips.run) : null }
    rig.anim = { mixer, actions }
    actions.idle.reset().setEffectiveWeight(1).play()
    actions.walk.reset().setEffectiveWeight(0).play()
    if (actions.run) actions.run.setEffectiveWeight(0)
    rig.previousAction = actions.idle
    rig.gait = 0
    rig.stride = 1
    const removeKeyboard = bindKeyboardInput(runtime.input, window, document)
    readyCallback.current?.(); invalidate()
    return () => {
      removeKeyboard(); mixer.stopAllAction(); mixer.uncacheRoot(asset.model)
      if (rig.anim?.mixer === mixer) { rig.anim = null; rig.previousAction = null }
      asset.skeletons.forEach((skeleton) => skeleton.dispose())
      if (runtime.isOwner(session.owner)) { camera.position.copy(oldPosition); camera.quaternion.copy(oldQuaternion) }
      runtime.release(session.owner)
    }
  }, [asset, camera, invalidate, rig, runtime, session])

  useEffect(() => { runtime.input.suspend('menu', paused); return () => runtime.input.suspend('menu', false) }, [paused, runtime])

  useEffect(() => {
    const canvas = gl.domElement
    let pointer: number | null = null, x = 0, y = 0, startX = 0, startY = 0, startTime = 0
    const oldTouchAction = canvas.style.touchAction
    const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -world.floorY), hit = new THREE.Vector3()
    canvas.style.touchAction = 'none'
    const down = (event: PointerEvent) => {
      if (pointer !== null || event.button !== 0 || runtime.input.getState().suspended) return
      pointer = event.pointerId; x = startX = event.clientX; y = startY = event.clientY; startTime = performance.now()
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
      // A short, nearly stationary press is a tap: walk there instead of looking around.
      if (event.type === 'pointerup' && floorTap.current && Math.hypot(event.clientX - startX, event.clientY - startY) < 6
        && performance.now() - startTime < 350 && !runtime.input.getState().suspended) {
        const rect = canvas.getBoundingClientRect()
        ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
        raycaster.setFromCamera(ndc, camera)
        if (raycaster.ray.intersectPlane(floor, hit)) floorTap.current({ x: hit.x, z: hit.z })
      }
    }
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('lostpointercapture', end)
    return () => {
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', end); canvas.removeEventListener('pointercancel', end); canvas.removeEventListener('lostpointercapture', end)
      if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
      canvas.style.touchAction = oldTouchAction
    }
  }, [camera, gl, invalidate, runtime, world.floorY])

  useFrame((state, frameDelta) => {
    if (!runtime.isOwner(session.owner) || !body.current) return
    const delta = Math.min(Math.max(frameDelta, 0), 0.1), input = runtime.input.consumeFrame()
    rig.yaw -= input.lookX * 0.003
    rig.yaw = Math.atan2(Math.sin(rig.yaw), Math.cos(rig.yaw))
    rig.idleLook = input.lookX || input.lookY ? 0 : rig.idleLook + delta
    rig.pitch = clamp(rig.pitch + input.lookY * 0.0025, 0.1, 0.7)
    const relocation = runtime.consumeRelocation()
    const reset = input.resetRequested ? world.spawn : relocation
    if (reset && relocatePlayer(session.player, reset, world)) {
      runtime.input.clear(); session.tracker.clear(); rig.initialized = false; rig.route = null
      input.right = 0; input.forward = 0
    }
    // Autopilot (click-to-walk / destination routes). Any manual movement cancels it.
    const requested = runtime.consumeRoute()
    if (requested) { rig.route = requested.length ? requested : null; rig.stuck = 0 }
    let moveRight = input.right, moveForward = input.forward
    if (moveRight || moveForward || paused || input.suspended) rig.route = null
    else if (rig.route) {
      const p = session.player
      while (rig.route.length && Math.hypot(rig.route[0].x - p.x, rig.route[0].z - p.z) < (rig.route.length === 1 ? 0.2 : 0.45)) rig.route.shift()
      if (!rig.route.length) rig.route = null
      else {
        const wp = rig.route[0], dx = wp.x - p.x, dz = wp.z - p.z, length = Math.hypot(dx, dz)
        const ease = rig.route.length === 1 ? Math.min(1, length / 0.9) : 1
        const wx = dx / length * ease, wz = dz / length * ease
        // Inverse of the simulation's camera-relative mapping (the 2x2 map is its own inverse).
        moveRight = wx * Math.cos(rig.yaw) - wz * Math.sin(rig.yaw)
        moveForward = -wx * Math.sin(rig.yaw) - wz * Math.cos(rig.yaw)
        rig.stuck = p.collided && p.speed < 0.15 ? rig.stuck + delta : 0
        if (rig.stuck > 0.8) rig.route = null
      }
    }
    advancePlayer(session.player, { right: moveRight, forward: moveForward, cameraYaw: rig.yaw, running: input.running, paused: paused || input.suspended }, delta, world, config)
    const player = session.player
    // Gentle trailing camera: only while walking forward / on a route, after the visitor stops steering the view.
    if (!reducedMotion && !focus && player.speed > 0.3 && rig.idleLook > 1.2 && (rig.route || (moveForward > 0.5 && Math.abs(moveRight) < 0.3))) {
      const behind = player.facingYaw + Math.PI
      rig.yaw += Math.atan2(Math.sin(behind - rig.yaw), Math.cos(behind - rig.yaw)) * (1 - Math.exp(-0.9 * delta))
    }
    body.current.position.set(player.x, player.y, player.z)
    body.current.rotation.y = player.facingYaw
    const anim = rig.anim
    if (anim) {
      const moving = player.locomotion !== 'idle' && player.speed > 0.08
      const gaitTarget = moving ? 1 : 0
      // Slow blend: a step begins and ends over roughly half a second, without a pose pop.
      rig.gait += (gaitTarget - rig.gait) * (1 - Math.exp(-(reducedMotion ? 18 : 3.2) * delta))
      if (rig.gait < 0.001) rig.gait = 0
      if (rig.gait > 0.999) rig.gait = 1
      const brisk = player.locomotion === 'run' && anim.actions.run
      const active = brisk ? anim.actions.run! : anim.actions.walk
      if (brisk && !anim.actions.run!.isRunning()) anim.actions.run!.play()
      const nominal = brisk ? nominalRunSpeed : nominalWalkSpeed
      // Keep playback inside a believable walk. Faster than this and the same clip looks like a slide.
      const strideTarget = player.speed < 0.15 ? 0.92 : clamp(player.speed / nominal, 0.85, 1.85)
      rig.stride += (strideTarget - rig.stride) * (1 - Math.exp(-3.2 * delta))
      active.timeScale = rig.stride
      anim.actions.idle.setEffectiveWeight(1 - rig.gait)
      anim.actions.walk.setEffectiveWeight(brisk ? 0 : rig.gait)
      if (anim.actions.run) anim.actions.run.setEffectiveWeight(brisk ? rig.gait : 0)
      rig.previousAction = active
      anim.mixer.update(Math.min(delta, 0.05))
    }

    // Look slightly ahead of the chest so the follow camera eases instead of sticking to the collar.
    const lead = reducedMotion ? 0 : 0.1
    rig.target.set(player.x + player.velocityX * lead, player.y + 1.48, player.z + player.velocityZ * lead)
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
    if (focus) {
      // Inspection: authored framing, no obstruction pull-in (the eye point is validated by the caller).
      rig.desired.set(focus.eye.x, focus.eye.y, focus.eye.z)
      if (!rig.initialized || reducedMotion) rig.candidate.copy(rig.desired)
      else rig.candidate.copy(camera.position).lerp(rig.desired, 1 - Math.exp(-3.5 * delta))
      camera.position.copy(rig.candidate)
      body.current.visible = false // inspection is a first-person look at the exhibit
      if (reducedMotion) rig.look.set(focus.target.x, focus.target.y, focus.target.z)
      else rig.look.lerp(rig.lookGoal.set(focus.target.x, focus.target.y, focus.target.z), 1 - Math.exp(-4 * delta))
      camera.lookAt(rig.look)
      rig.initialized = true
    } else {
    if (!rig.initialized || reducedMotion) rig.candidate.copy(rig.desired)
    else rig.candidate.copy(camera.position).lerp(rig.desired, 1 - Math.exp(-3.6 * delta))
    // Recheck the damped candidate as well as the desired endpoint around corners.
    const candidateLength = rig.target.distanceTo(rig.candidate)
    const candidateHit = firstObstruction(rig.target, rig.candidate, world.cameraObstacles, 0.18)
    if (candidateHit !== null && candidateLength > 1e-6) rig.candidate.sub(rig.target).multiplyScalar(Math.max(0, candidateHit - 0.04 / candidateLength)).add(rig.target)
    camera.position.copy(rig.candidate)
    // Never render the camera inside the visitor: fade out when the collision-aware boom is very short.
    body.current.visible = camera.position.distanceTo(rig.target) > 0.75
    if (!rig.initialized || reducedMotion) rig.look.copy(rig.target)
    else rig.look.lerp(rig.target, 1 - Math.exp(-8 * delta))
    if (camera.position.distanceToSquared(rig.look) > 1e-8) camera.lookAt(rig.look)
    rig.initialized = true
    }

    const nearbyId = session.tracker.update(player, targets)
    if (input.interactionRequested && !input.suspended && !paused) {
      const selected = session.tracker.select()
      if (selected) onInteraction?.(selected)
    }
    runtime.publish(player, nearbyId, state.clock.elapsedTime, paused || input.suspended, false,
      { cameraYaw: rig.yaw, cameraMode: focus ? 'inspect' : 'follow', routeActive: !!rig.route })
    // The human's idle/walk clips remain live even if a surrounding Canvas used demand mode.
    invalidate()
  }, -1)

  return <group ref={body}><primitive object={asset.model} dispose={null} /></group>
}
