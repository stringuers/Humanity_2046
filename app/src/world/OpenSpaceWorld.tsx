/**
 * The playable open-space museum: architecture, lighting, bound exhibits and the
 * avatar-driven WalkingRig, all positioned from validated navigation metadata.
 */
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createWalkWorld, parseNavigationMetadata, type NavigationMetadata } from '@/engine/walk/navMetadata'
import { WalkingRig } from '@/engine/walk/WalkingRig'
import { walkingRuntimeStore } from '@/engine/walk/runtimeStore'
import type { ProximityTarget } from '@/engine/walk/proximity'
import { canStand, type Point3, type WalkWorld } from '@/engine/walk/worldLayout'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMuseumStore } from '@/store/museumStore'
import {
  AVATAR, EXHIBIT_BINDINGS, OPEN_SPACE_ORIGIN, SEGMENTS, buildWorldMap, withApprovedDomains, type ExhibitBinding,
} from './worldContract'
import { useWorldStore } from './worldStore'
import { buildRouteGrid, type RouteGrid } from './route'
import { interactWith, relocateToYear, requestRouteTo, setActiveRouteGrid, startWorldBridge } from './worldRuntime'

const segment = SEGMENTS.find((s) => s.status === 'built' && s.model && s.nav)!

interface LoadedWorld { nav: NavigationMetadata; world: WalkWorld; grid: RouteGrid }

type JsonPassage = { id: string; year: number; x: number; z: [number, number] }
function readPassages(raw: unknown): JsonPassage[] {
  const list = (raw as { passages?: unknown })?.passages
  if (!Array.isArray(list)) return []
  return list.filter((p): p is JsonPassage => typeof p === 'object' && p !== null
    && typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,16}$/.test(p.id) && Number.isInteger(p.year)
    && Number.isFinite(p.x) && Array.isArray(p.z) && p.z.length === 2 && p.z.every(Number.isFinite)).slice(0, 32)
}

let loading: Promise<LoadedWorld> | null = null
function loadWorld(): Promise<LoadedWorld> {
  loading ??= fetch(segment.nav!, { credentials: 'same-origin' })
    .then((response) => {
      if (!response.ok) throw new Error(`Navigation metadata HTTP ${response.status}`)
      return response.json()
    })
    .then((raw: unknown) => {
      const nav = withApprovedDomains(parseNavigationMetadata(raw))
      const authored = createWalkWorld(nav, { position: OPEN_SPACE_ORIGIN })
      // Start the visitor a few metres inside the entrance so the follow camera has room behind them.
      const start = { x: authored.spawn.x, y: authored.spawn.y, z: authored.spawn.z - 3.4 }
      const world = canStand(authored, start) ? { ...authored, spawn: start } : authored
      useWorldStore.getState().setMap(buildWorldMap(nav, readPassages(raw)))
      return { nav, world, grid: buildRouteGrid(world) }
    })
    .catch((error) => { loading = null; throw error })
  return loading
}


function OpenSpaceArchitecture() {
  const { scene } = useGLTF(segment.model!)
  useEffect(() => {
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      const name = object.name + ' ' + (object.parent?.name ?? '')
      const isFloor = /Floor|Inlay|Medallion/i.test(name)
      const isLight = /Skylight|VEIL|Diffuser/i.test(name)
      object.receiveShadow = !isLight
      object.castShadow = !isFloor && !isLight
    })
  }, [scene])
  return <primitive object={scene} position={OPEN_SPACE_ORIGIN as [number, number, number]} dispose={null} />
}

/** Sun through the skylights + soft sky fill. Shadow frustum fits the resident segment only. */
function OpenSpaceLighting({ world }: { world: WalkWorld }) {
  const { center, half } = useMemo(() => {
    const xs = world.surfaces.flatMap((s) => [s.minX, s.maxX]), zs = world.surfaces.flatMap((s) => [s.minZ, s.maxZ])
    const c = new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2)
    return { center: c, half: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2 + 4 }
  }, [world])
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.copy(center); return o }, [center])
  const sun = useMemo(() => new THREE.Vector3(-0.42, 0.82, 0.38).normalize().multiplyScalar(48).add(center), [center])
  return (
    <>
      <primitive object={target} />
      <directionalLight
        position={sun.toArray()} target={target} intensity={3.1} color="#FFF0D6" castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-half} shadow-camera-right={half} shadow-camera-top={half} shadow-camera-bottom={-half}
        shadow-camera-near={1} shadow-camera-far={110}
      />
      <hemisphereLight args={['#FBF4E6', '#5B5446', 1.05]} />
      <ambientLight intensity={0.18} />
    </>
  )
}

/** Fit a model into the plinth's display volume and stand it on the plinth top. */
function fitOnPlinth(object: THREE.Object3D, maxSize: number) {
  object.position.set(0, 0, 0)
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object), size = box.getSize(new THREE.Vector3())
  const scale = Math.min(1, maxSize / Math.max(size.x, size.y, size.z, 1e-3))
  const wrapper = new THREE.Group()
  wrapper.add(object)
  object.scale.multiplyScalar(scale)
  object.updateMatrixWorld(true)
  const fitted = new THREE.Box3().setFromObject(object), c = fitted.getCenter(new THREE.Vector3())
  object.position.set(-c.x, -fitted.min.y, -c.z)
  object.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true } })
  return wrapper
}

function CuratedExhibit({ binding, at }: { binding: ExhibitBinding; at: Point3 }) {
  const { scene } = useGLTF(binding.model!)
  const model = useMemo(() => fitOnPlinth(scene.clone(true), 0.95), [scene])
  return <ExhibitStage at={at}><primitive object={model} /></ExhibitStage>
}

function LegacyExhibit({ binding, at }: { binding: ExhibitBinding; at: Point3 }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/artifacts/collection-artifacts.glb`)
  const model = useMemo(() => {
    const node = scene.getObjectByName(binding.legacyNode!)
    return node ? fitOnPlinth(node.clone(true), 0.95) : null
  }, [scene, binding.legacyNode])
  return model ? <ExhibitStage at={at}><primitive object={model} /></ExhibitStage> : null
}

function ExhibitStage({ at, children }: { at: Point3; children: React.ReactNode }) {
  return (
    <group position={[at.x, at.y, at.z]}>
      {children}
      <pointLight position={[0, 1.55, 0.95]} intensity={2.4} distance={3.2} decay={2} color="#FFE3B0" />
    </group>
  )
}

function inspectionFraming(binding: ExhibitBinding, world: WalkWorld): { target: Point3; eye: Point3 } | null {
  const a = world.anchors[binding.anchor], p = walkingRuntimeStore.getSnapshot().position
  if (!a) return null
  let dx = (p?.x ?? a.x) - a.x, dz = (p?.z ?? a.z + 1) - a.z
  const length = Math.hypot(dx, dz) || 1
  dx /= length; dz /= length
  return { target: { x: a.x, y: a.y + 0.38, z: a.z }, eye: { x: a.x + dx * 1.75, y: a.y + 0.72, z: a.z + dz * 1.75 } }
}

const QA = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('qa')
/** ?qa only: measured frame metrics for automated browser validation (read before info reset). */
function QaMetrics() {
  const gl = useThree((s) => s.gl)
  const ref = useRef({ frames: 0, time: 0, calls: 0, triangles: 0 })
  useFrame((_, delta) => {
    const acc = ref.current
    acc.frames += 1; acc.time += delta
    acc.calls = gl.info.render.calls; acc.triangles = gl.info.render.triangles
    if (acc.time >= 1) {
      window.__WORLD_QA__ = { ...(window.__WORLD_QA__ ?? {}), fps: Math.round(acc.frames / acc.time), drawCalls: acc.calls, triangles: acc.triangles,
        textures: gl.info.memory.textures, geometries: gl.info.memory.geometries }
      acc.frames = 0; acc.time = 0
    }
  }, -2)
  return null
}

function WalkingWorld({ loaded }: { loaded: LoadedWorld }) {
  const reducedMotion = useEffectiveReducedMotion()
  const panel = useMuseumStore((s) => s.panel)
  const selectedArtifact = useMuseumStore((s) => s.selectedArtifact)
  const inspecting = useWorldStore((s) => s.inspecting)
  const { world } = loaded

  const targets = useMemo<ProximityTarget[]>(() => [
    ...EXHIBIT_BINDINGS.flatMap((b) => {
      const a = world.anchors[b.anchor]
      return a ? [{ id: b.exhibitId, position: { x: a.x, y: 0, z: a.z } }] : []
    }),
    ...Object.entries(world.anchors).filter(([k]) => k.startsWith('CHALLENGE_ENTRANCE_'))
      .map(([k, a]) => ({ id: `challenge:${k.replace('CHALLENGE_ENTRANCE_', '')}`, position: { x: a.x, y: 0, z: a.z } })),
  ], [world])

  // Framing is captured once when inspection starts (from the visitor's side of the plinth).
  const focus = useMemo(() => {
    const binding = EXHIBIT_BINDINGS.find((b) => b.exhibitId === inspecting)
    return binding ? inspectionFraming(binding, world) : null
  }, [inspecting, world])

  useEffect(() => {
    setActiveRouteGrid(loaded.grid)
    const stop = startWorldBridge(world)
    return () => { stop(); setActiveRouteGrid(null, loaded.grid) }
  }, [loaded, world])

  // Annual navigation from the UI is secondary accessible travel: relocate to that year's bay.
  const selectedYear = useMuseumStore((s) => s.selectedYear)
  useEffect(() => {
    if (selectedYear !== null && !useMuseumStore.getState().selectedArtifact && !useWorldStore.getState().inspecting) relocateToYear(selectedYear, world)
  }, [selectedYear, world])

  return (
    <>
      <OpenSpaceLighting world={world} />
      {QA && <QaMetrics />}
      <Suspense fallback={null}>
        {EXHIBIT_BINDINGS.map((b) => {
          const at = world.anchors[b.anchor]
          if (!at) return null
          return b.source === 'curated' ? <CuratedExhibit key={b.exhibitId} binding={b} at={at} /> : <LegacyExhibit key={b.exhibitId} binding={b} at={at} />
        })}
      </Suspense>
      <WalkingRig
        world={world}
        avatarUrl={AVATAR.url}
        targets={targets}
        paused={panel !== null || selectedArtifact !== null || inspecting !== null}
        reducedMotion={reducedMotion}
        nominalWalkSpeed={AVATAR.nominalWalkSpeed}
        controller={{ walkSpeed: AVATAR.walkSpeed, runSpeed: AVATAR.briskSpeed, radius: AVATAR.radius, height: AVATAR.height, acceleration: 6, deceleration: 9, turnRate: 9 }}
        cameraDistance={4.2}
        initialPitch={0.22}
        focus={focus}
        onFloorTap={(point) => { requestRouteTo(point) }}
        onInteraction={(id) => interactWith(id)}
      />
    </>
  )
}

export function OpenSpaceWorld() {
  const [loaded, setLoaded] = useState<LoadedWorld | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    loadWorld().then((w) => { if (live) setLoaded(w) }, (e: unknown) => {
      if (!live) return
      const message = e instanceof Error ? e.message : String(e)
      console.error('Open-space world failed to load', e)
      setError(message); walkingRuntimeStore.setLoading('error', message)
    })
    return () => { live = false }
  }, [])
  return (
    <>
      <Suspense fallback={null}><OpenSpaceArchitecture /></Suspense>
      {loaded && !error && <WalkingWorld loaded={loaded} />}
    </>
  )
}

useGLTF.preload(segment.model!)
useGLTF.preload(AVATAR.url)
