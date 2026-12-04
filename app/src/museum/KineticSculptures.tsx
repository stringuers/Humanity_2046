import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { artifacts } from '@/data/artifacts'
import { annualMarkers } from '@/data/catalog'
import { galleryRooms } from '@/data/rooms'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMuseumStore, useMemoryProgress } from '@/store/museumStore'
import type { Room, TimelineZone } from '@/types/museum'

export const DURATION = 24
const CAPTURE = new URLSearchParams(window.location.search).has('capture')
const GOLD = '#C4A46C'
const IVORY = '#F4EFE4'

function interactive(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  document.body.style.cursor = 'pointer'
}

function sceneTime(time: number) {
  return CAPTURE ? 0 : window.__MUSEUM_TIME__ ?? time
}

/**
 * Living timeline helix. Mirrors HELIX in app/blender/scripts/hall/build_central_hall.py, which
 * builds the static bronze rail, spokes and spine into central-hall.glb (TL_MARKER_<year> anchors).
 * Blender (x, y, z) maps to runtime (x, z, -y); angles are Blender degrees.
 */
const HELIX = { radius: 2.7, z0: 1.05, step: 0.16, phi0: -135, dphi: 20.25, firstYear: 2006 } as const
const MARKER_OFFSET = 0.17 // markers sit just outside the rail, facing outward

function helixPosition(year: number, radius: number = HELIX.radius): THREE.Vector3 {
  const index = year - HELIX.firstYear
  const phi = THREE.MathUtils.degToRad(HELIX.phi0 + index * HELIX.dphi)
  return new THREE.Vector3(radius * Math.cos(phi), HELIX.z0 + index * HELIX.step, -radius * Math.sin(phi))
}

const ZONE_STYLE: Record<TimelineZone, { label: string; color: string; emissive: number; metalness: number }> = {
  'documented-period': { label: 'Documented period', color: GOLD, emissive: 0.12, metalness: 0.85 },
  'research-and-scenarios': { label: 'Research & scenarios', color: '#8EAE91', emissive: 0.35, metalness: 0.2 },
  'speculative-horizon': { label: 'Speculative horizon', color: IVORY, emissive: 0.75, metalness: 0.05 },
}
const ZONES = Object.keys(ZONE_STYLE) as TimelineZone[]

function ZoneMarkers({ zone, onHover }: { zone: TimelineZone; onHover: (year: number | null) => void }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((state) => state.invalidate)
  const selectYear = useMuseumStore((state) => state.selectYear)
  const selectedYear = useMuseumStore((state) => state.selectedYear)
  const [hovered, setHovered] = useState<number | null>(null)
  const markers = useMemo(() => annualMarkers.filter((marker) => marker.zone === zone), [zone])
  const style = ZONE_STYLE[zone]

  useLayoutEffect(() => {
    const instances = mesh.current
    if (!instances) return
    const matrix = new THREE.Matrix4()
    const quaternion = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    markers.forEach((marker, index) => {
      const position = helixPosition(marker.year, HELIX.radius + MARKER_OFFSET)
      const outward = new THREE.Vector3(position.x, 0, position.z).normalize()
      // Disc axis (cylinder Y) points outward so the face reads from the hall.
      quaternion.setFromUnitVectors(up, outward)
      const emphasis = marker.year === hovered || marker.year === selectedYear ? 1.4 : 1
      const size = (marker.artifactIds.length ? 1.25 : 1) * emphasis
      scale.set(size, size, size)
      matrix.compose(position, quaternion, scale)
      instances.setMatrixAt(index, matrix)
    })
    instances.instanceMatrix.needsUpdate = true
    invalidate()
  }, [hovered, invalidate, markers, selectedYear])

  const yearAt = (instanceId: number | undefined) => (instanceId === undefined ? null : markers[instanceId]?.year ?? null)

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, markers.length]}
      name={`Timeline_Markers_${zone}`}
      onClick={(event) => {
        event.stopPropagation()
        const year = yearAt(event.instanceId)
        if (year !== null) selectYear(year)
      }}
      onPointerMove={(event) => {
        interactive(event)
        const year = yearAt(event.instanceId)
        if (year !== hovered) {
          setHovered(year)
          onHover(year)
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
        setHovered(null)
        onHover(null)
      }}
    >
      {zone === 'speculative-horizon'
        ? <torusGeometry args={[0.1, 0.022, 8, 28]} />
        : <cylinderGeometry args={[0.115, 0.115, 0.03, 28]} />}
      <meshStandardMaterial
        color={style.color}
        emissive={style.color}
        emissiveIntensity={style.emissive}
        metalness={style.metalness}
        roughness={0.3}
      />
    </instancedMesh>
  )
}

function ExhibitGlows() {
  // A small glowing orb marks years that hold at least one exhibit in the collection.
  const marked = useMemo(
    () => annualMarkers.filter((marker) => marker.artifactIds.length > 0).map((marker) => ({
      year: marker.year,
      position: helixPosition(marker.year, HELIX.radius + MARKER_OFFSET + 0.07),
      color: artifacts.find((item) => item.id === marker.artifactIds[0])?.color ?? GOLD,
    })),
    [],
  )
  return (
    <group name="Timeline_Exhibit_Glows">
      {marked.map((item) => (
        <mesh key={item.year} position={item.position} raycast={() => null}>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshStandardMaterial color={item.color} emissive={item.color} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export function TimelineSculpture() {
  const openPanel = useMuseumStore((state) => state.openPanel)
  const [hovered, setHovered] = useState<number | null>(null)
  const hoveredMarker = hovered === null ? null : annualMarkers.find((marker) => marker.year === hovered) ?? null

  return (
    <group name="The_Living_Timeline">
      {ZONES.map((zone) => <ZoneMarkers key={zone} zone={zone} onHover={setHovered} />)}
      <ExhibitGlows />
      {hoveredMarker && (
        <Html
          position={helixPosition(hoveredMarker.year, HELIX.radius + 0.75).toArray()}
          center
          distanceFactor={14}
          zIndexRange={[16, 0]}
          style={{ pointerEvents: 'none' }}
        >
          {/* Inline override: .hotspot enables pointer events, which would steal hover from the canvas. */}
          <div className="hotspot" role="status" style={{ pointerEvents: 'none' }}>
            {hoveredMarker.year} <span>{ZONE_STYLE[hoveredMarker.zone].label} · {hoveredMarker.artifactIds.length
              ? `${hoveredMarker.artifactIds.length} exposition${hoveredMarker.artifactIds.length > 1 ? 's' : ''}`
              : 'Aucune exposition enregistrée'}</span>
          </div>
        </Html>
      )}
      {/* Plinth label at the dais front, at eye level and clear of the HUD. */}
      <Html position={[0, 0.95, 4.75]} center distanceFactor={10} zIndexRange={[15, 0]}>
        <button className="hotspot hotspot--timeline" onClick={() => openPanel('timeline')}>
          <span className="hotspot__pulse" />
          Chronologie vivante <span>2006—2046</span>
        </button>
      </Html>
    </group>
  )
}

export function GalleryArchive({ room }: { room: Room }) {
  const surveyed = useMuseumStore((state) => state.surveyedGalleries.includes(room.id))
  const openPanel = useMuseumStore((state) => state.openPanel)
  const currentRoom = useMuseumStore((state) => state.room)
  const ring = useRef<THREE.Group>(null)
  const reducedMotion = useEffectiveReducedMotion()

  useFrame(({ clock }) => {
    if (!ring.current || reducedMotion) return
    const t = sceneTime(clock.elapsedTime)
    ring.current.rotation.y = (t / DURATION) * Math.PI * 2
  })

  return (
    <group position={[0, 0.52, -1]} name={`Archive_${room.id}`}>
      <group ref={ring}>
        <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[1.15, 0.045, 8, 48]} />
          <meshStandardMaterial color={room.accent} metalness={0.7} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.35, 0]} rotation={[0.35, 0, Math.PI / 2]}>
          <torusGeometry args={[0.82, 0.022, 8, 48]} />
          <meshStandardMaterial color={IVORY} emissive={room.accent} emissiveIntensity={surveyed ? 1.1 : 0.18} />
        </mesh>
      </group>
      <mesh
        position={[0, 1.35, 0]}
        castShadow
        onClick={(event) => {
          interactive(event)
          openPanel('gallery', room.id)
        }}
        onPointerOver={interactive}
        onPointerOut={() => (document.body.style.cursor = 'default')}
      >
        <octahedronGeometry args={[0.54, 1]} />
        <meshStandardMaterial
          color={surveyed ? room.accent : '#294239'}
          emissive={room.accent}
          emissiveIntensity={surveyed ? 1.2 : 0.2}
          roughness={0.24}
          metalness={0.25}
        />
      </mesh>
      {currentRoom === room.id && <Html position={[0, 2.75, 0]} center distanceFactor={17} zIndexRange={[15, 0]}>
        <button className={`hotspot ${surveyed ? 'hotspot--restored' : ''}`} onClick={() => openPanel('gallery', room.id)}>
          <span className="hotspot__pulse" />
          {surveyed ? 'Threshold restored' : 'Incomplete memory'}
        </button>
      </Html>}
    </group>
  )
}

function PossibilityParticles({ progress }: { progress: number }) {
  const points = useRef<THREE.Points>(null)
  const reducedMotion = useEffectiveReducedMotion()
  const geometry = useMemo(() => {
    const positions = new Float32Array(90 * 3)
    for (let index = 0; index < 90; index += 1) {
      const angle = index * 2.39996
      const radius = 0.8 + ((index * 37) % 100) / 28
      positions[index * 3] = Math.cos(angle) * radius
      positions[index * 3 + 1] = 0.4 + ((index * 53) % 100) / 18
      positions[index * 3 + 2] = Math.sin(angle) * radius
    }
    const result = new THREE.BufferGeometry()
    result.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return result
  }, [])

  useFrame(({ clock }) => {
    if (!points.current || reducedMotion) return
    const t = sceneTime(clock.elapsedTime)
    points.current.rotation.y = (t / DURATION) * Math.PI * 2
  })

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial color={GOLD} size={0.055 + progress * 0.035} transparent opacity={0.25 + progress * 0.65} depthWrite={false} />
    </points>
  )
}

export function PossibilityTree() {
  const { percent, viewed, surveyed } = useMemoryProgress()
  const progress = percent / 100
  const openPanel = useMuseumStore((state) => state.openPanel)
  const leaves = useRef<THREE.InstancedMesh>(null)
  const branches = useMemo(() => {
    const result: Array<{ position: THREE.Vector3; quaternion: THREE.Quaternion; length: number }> = []
    for (let index = 0; index < 18; index += 1) {
      const angle = index * 2.39996
      const start = new THREE.Vector3(0, 0.7 + (index % 5) * 0.48, 0)
      const radius = 1.15 + (index % 4) * 0.38
      const end = new THREE.Vector3(Math.cos(angle) * radius, 2.3 + (index % 6) * 0.48, Math.sin(angle) * radius)
      const direction = end.clone().sub(start)
      result.push({
        position: start.clone().add(end).multiplyScalar(0.5),
        quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()),
        length: direction.length(),
      })
    }
    return result
  }, [])

  useLayoutEffect(() => {
    if (!leaves.current) return
    const matrix = new THREE.Matrix4()
    const position = new THREE.Vector3()
    const quaternion = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    for (let index = 0; index < 54; index += 1) {
      const angle = index * 2.39996
      const radius = 1.25 + ((index * 17) % 10) * 0.17
      position.set(Math.cos(angle) * radius, 2.15 + ((index * 29) % 24) * 0.14, Math.sin(angle) * radius)
      quaternion.setFromEuler(new THREE.Euler((index % 4) * 0.2, angle, (index % 3) * 0.3))
      const size = 0.11 + (index % 5) * 0.018 + progress * 0.035
      scale.set(size * 1.6, size, size)
      matrix.compose(position, quaternion, scale)
      leaves.current.setMatrixAt(index, matrix)
    }
    leaves.current.instanceMatrix.needsUpdate = true
  }, [progress])

  return (
    <group position={[0, 0.52, 28]} name="Possibility_Tree">
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.48, 3.1, 12]} />
        <meshStandardMaterial color="#79583A" roughness={0.68} />
      </mesh>
      {branches.map((branch, index) => (
        <mesh key={index} position={branch.position} quaternion={branch.quaternion} castShadow>
          <cylinderGeometry args={[0.035, 0.09, branch.length, 8]} />
          <meshStandardMaterial color="#8D6B43" roughness={0.62} />
        </mesh>
      ))}
      <instancedMesh ref={leaves} args={[undefined, undefined, 54]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color={progress > 0.65 ? '#D7BD7A' : '#537C62'}
          emissive={GOLD}
          emissiveIntensity={0.08 + progress * 1.5}
          roughness={0.42}
        />
      </instancedMesh>
      <PossibilityParticles progress={progress} />
      <Html position={[0, 5.65, 0]} center distanceFactor={17} zIndexRange={[15, 0]}>
        <button className="hotspot hotspot--restored" onClick={() => openPanel('timeline')}>
          <span className="hotspot__pulse" />
          Memory constellation <span>{viewed + surveyed}/11 · {percent}%</span>
        </button>
      </Html>
    </group>
  )
}

export function GallerySculptures() {
  return galleryRooms.map((room) => (
    <group key={room.id} position={room.position} rotation={[0, room.rotationY ?? 0, 0]}>
      <GalleryArchive room={room} />
    </group>
  ))
}
