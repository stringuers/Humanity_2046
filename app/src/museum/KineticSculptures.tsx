import { useLayoutEffect, useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { artifacts, timelineYears } from '@/data/artifacts'
import { galleryRooms } from '@/data/rooms'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMuseumStore, useMemoryProgress } from '@/store/museumStore'
import type { Room } from '@/types/museum'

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

export function TimelineSculpture() {
  const root = useRef<THREE.Group>(null)
  const orbit = useRef<THREE.Group>(null)
  const openPanel = useMuseumStore((state) => state.openPanel)
  const reducedMotion = useEffectiveReducedMotion()
  const nodes = useMemo(
    () =>
      timelineYears.map((year, index) => {
        const angle = index * 2.39996
        const radius = 1.25 + (index % 3) * 0.38
        return {
          year,
          position: [Math.cos(angle) * radius, 0.65 + index * 0.43, Math.sin(angle) * radius] as [number, number, number],
          artifact: artifacts.find((item) => item.year === year),
        }
      }),
    [],
  )

  useFrame(({ clock }) => {
    if (!root.current || !orbit.current || reducedMotion) return
    const t = sceneTime(clock.elapsedTime)
    const phase = (t / DURATION) * Math.PI * 2
    root.current.rotation.y = phase
    orbit.current.rotation.y = -phase
  })

  return (
    <group position={[0, 0.55, 0]} name="The_Living_Timeline">
      <group ref={root}>
        <mesh rotation={[Math.PI / 2.6, 0, 0]} castShadow>
          <torusGeometry args={[2.05, 0.035, 8, 96]} />
          <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh rotation={[Math.PI / 1.9, 0.4, 0.3]} castShadow>
          <torusGeometry args={[1.48, 0.025, 8, 72]} />
          <meshStandardMaterial color={IVORY} emissive={GOLD} emissiveIntensity={0.15} />
        </mesh>
        <group ref={orbit}>
          {nodes.map((node) => (
            <mesh key={node.year} position={node.position} castShadow>
              <icosahedronGeometry args={[node.artifact ? 0.21 : 0.14, 1]} />
              <meshStandardMaterial
                color={node.artifact?.color ?? GOLD}
                emissive={node.artifact?.color ?? GOLD}
                emissiveIntensity={node.artifact ? 0.6 : 0.22}
                roughness={0.28}
              />
            </mesh>
          ))}
        </group>
        <mesh
          onClick={(event) => {
            interactive(event)
            openPanel('timeline')
          }}
          onPointerOver={interactive}
          onPointerOut={() => (document.body.style.cursor = 'default')}
        >
          <cylinderGeometry args={[0.055, 0.055, 4.1, 12]} />
          <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.45} />
        </mesh>
      </group>
      <Html position={[0, 4.45, 0]} center distanceFactor={18} zIndexRange={[15, 0]}>
        <button className="hotspot hotspot--timeline" onClick={() => openPanel('timeline')}>
          <span className="hotspot__pulse" />
          Living timeline <span>2006—2046</span>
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
