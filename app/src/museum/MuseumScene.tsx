import { Suspense, useEffect, useRef } from 'react'
import { Clone, Html, OrbitControls, useGLTF } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import gsap from 'gsap'
import { artifacts } from '@/data/artifacts'
import { roomById, rooms } from '@/data/rooms'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'
import { useMuseumStore } from '@/store/museumStore'
import { GalleryArchive, PossibilityTree, TimelineSculpture } from './KineticSculptures'
import { OliveTrees } from './OliveTrees'
import { OpenSpaceWorld } from '@/world/OpenSpaceWorld'
import type { Room } from '@/types/museum'

const architecturePath = `${import.meta.env.BASE_URL}models/architecture/`
/** The legacy camera-only Collection Walk stays reachable for regression comparison: ?walk=legacy */
const legacyWalk = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('walk') === 'legacy'
const isWalkingRoom = (room: string) => room === 'collection' && !legacyWalk
const artifactYears: Record<string, string> = {
  '2007': 'personal-interface',
  '2012': 'genome-editors',
  '2015': 'pluto-encounter',
  '2016': 'learning-machine',
  '2022': 'golden-eye',
  '2035': 'ocean-commons',
}

function CameraDirector() {
  const controls = useRef<OrbitControlsImpl>(null)
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)
  const roomId = useMuseumStore((state) => state.room)
  const selectedId = useMuseumStore((state) => state.selectedArtifact)
  const reducedMotion = useEffectiveReducedMotion()

  useEffect(() => {
    const room = roomById(roomId)
    const artifact = artifacts.find((item) => item.id === selectedId)
    const destination = artifact
      ? {
          camera: [artifact.position[0] * 0.35, 3.15, artifact.position[2] + 4.4] as [number, number, number],
          target: artifact.position,
        }
      : room
    const target = new THREE.Vector3(...destination.target)
    const position = new THREE.Vector3(...destination.camera)
    if (!controls.current) return
    gsap.killTweensOf(camera.position)
    gsap.killTweensOf(controls.current.target)
    if (reducedMotion || new URLSearchParams(window.location.search).has('capture')) {
      camera.position.copy(position)
      controls.current.target.copy(target)
      controls.current.update()
      invalidate()
      return
    }
    gsap.to(camera.position, {
      x: position.x,
      y: position.y,
      z: position.z,
      duration: 1.45,
      ease: 'power3.inOut',
      onUpdate: () => controls.current?.update(),
    })
    gsap.to(controls.current.target, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration: 1.45,
      ease: 'power3.inOut',
      onUpdate: () => controls.current?.update(),
    })
    const controlTarget = controls.current.target
    return () => {
      gsap.killTweensOf(camera.position)
      gsap.killTweensOf(controlTarget)
    }
  }, [camera, invalidate, reducedMotion, roomId, selectedId])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.28}
      minPolarAngle={0.58}
      maxPolarAngle={1.62}
      target={roomById('hall').target}
    />
  )
}

function RoomHotspots() {
  const currentRoom = useMuseumStore((state) => state.room)
  const travel = useMuseumStore((state) => state.travel)
  // Kept mounted and hidden outside the Hall: drei <Html> roots unmounting during a room
  // change race React 19's commit ("synchronously unmount a root" + removeChild errors).
  const inHall = currentRoom === 'hall'

  return (
    <group name="Museum_Destinations" visible={inHall}>
      {rooms
        .filter((room) => room.id !== 'hall')
        .map((room) => {
          const angle = ((room.angle ?? (room.id === 'collection' ? 90 : 270)) * Math.PI) / 180
          const radius = 12.6
          const position: [number, number, number] = [radius * Math.cos(angle), 2.25, -radius * Math.sin(angle)]
          return (
            <Html key={room.id} position={position} center distanceFactor={22} zIndexRange={[14, 0]}
              style={{ display: inHall ? undefined : 'none' }}>
              <button className="destination" onClick={() => travel(room.id)} tabIndex={inHall ? 0 : -1} aria-hidden={!inHall}>
                <span className="destination__marker" style={{ backgroundColor: room.accent }} />
                <span>{room.id === 'collection' ? 'Open Space' : room.id === 'forum' ? 'Forum' : room.id === 'hall' ? 'Hall' : `Défi ${room.shortTitle.slice(-2)}`}</span>
                <small>{room.id.startsWith('gallery') ? 'Galerie de défi' : room.id === 'forum' ? 'Finale partagée' : 'Collection principale'}</small>
              </button>
            </Html>
          )
        })}
    </group>
  )
}

function ArtifactCollection() {
  const gltf = useGLTF(`${import.meta.env.BASE_URL}models/artifacts/collection-artifacts.glb`)
  const currentRoom = useMuseumStore((state) => state.room)
  const selectedId = useMuseumStore((state) => state.selectedArtifact)
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  const viewed = useMuseumStore((state) => state.viewedArtifacts)

  useEffect(() => {
    gltf.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
  }, [gltf.scene])

  const selectMesh = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    let object: THREE.Object3D | null = event.object
    while (object && !object.name.startsWith('HOTSPOT_ARTIFACT_')) object = object.parent
    const year = object?.name.replace('HOTSPOT_ARTIFACT_', '')
    const id = year ? artifactYears[year] : undefined
    if (id) openArtifact(id)
  }

  return (
    <group name="Collection_Exhibits">
      <primitive
        object={gltf.scene}
        dispose={null}
        onClick={selectMesh}
        onPointerOver={(event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => (document.body.style.cursor = 'default')}
      />
      {currentRoom === 'collection' &&
        artifacts.map((artifact) => (
          <group key={artifact.id}>
            <Html position={[artifact.position[0], 4.35, artifact.position[2]]} center distanceFactor={16} zIndexRange={[14, 0]}>
              <button
                className={`artifact-marker ${selectedId === artifact.id ? 'is-active' : ''}`}
                onClick={() => openArtifact(artifact.id)}
              >
                <span>{artifact.year}</span>
                {artifact.title}
                {viewed.includes(artifact.id) && <i aria-label="Remembered" />}
              </button>
            </Html>
            {selectedId === artifact.id && (
              <pointLight position={[artifact.position[0], 3.2, artifact.position[2] + 0.8]} color={artifact.color} intensity={18} distance={6} />
            )}
          </group>
        ))}
    </group>
  )
}

function SceneReadiness() {
  // The Hall and selected destination must both resolve before declaring ready.
  useGLTF(`${architecturePath}central-hall.glb`)
  const setReady = useMuseumStore((state) => state.setSceneReady)
  const gl = useThree((state) => state.gl)
  const invalidate = useThree((state) => state.invalidate)
  const frames = useRef(0)

  useEffect(() => {
    window.__SCENE_READY__ = frames.current >= 3
    if (frames.current >= 3) setReady(true)
    window.__seek = (time: number) => {
      window.__MUSEUM_TIME__ = time
      invalidate()
    }
    return () => {
      window.__SCENE_READY__ = false
      delete window.__seek
      delete window.__MUSEUM_TIME__
      delete window.__MUSEUM_METRICS__
      setReady(false)
    }
  }, [invalidate, setReady])

  useFrame(() => {
    frames.current += 1
    if (frames.current < 3) invalidate()
    if (frames.current === 3) {
      window.__SCENE_READY__ = true
      setReady(true)
      invalidate()
    }
    if (frames.current === 12) {
      window.__MUSEUM_METRICS__ = {
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      }
    }
    gl.info.reset()
  })
  return null
}

function ArchitectureModel({ file, room }: { file: string; room?: Room }) {
  const { scene } = useGLTF(`${architecturePath}${file}`)
  useEffect(() => {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.receiveShadow = true
        object.castShadow = false
      }
    })
  }, [scene])
  return room
    ? <Clone object={scene} position={room.position} rotation={[0, room.rotationY ?? 0, 0]} dispose={null} />
    : <primitive object={scene} dispose={null} />
}

function Destination({ room }: { room: Room }) {
  if (room.id === 'collection') return legacyWalk
    ? <><ArchitectureModel file="collection-walk.glb" /><ArtifactCollection /></>
    : <OpenSpaceWorld />
  if (room.id === 'forum') return <><ArchitectureModel file="forum.glb" /><PossibilityTree /></>
  if (room.id.startsWith('gallery-')) return (
    <>
      <ArchitectureModel file="gallery-module.glb" room={room} />
      <group position={room.position} rotation={[0, room.rotationY ?? 0, 0]}><GalleryArchive room={room} /></group>
    </>
  )
  return null
}

function HallLighting() {
  return (
    <>
        <hemisphereLight args={['#F8F1DE', '#294238', 1.15]} />
        <ambientLight intensity={0.22} />
        <directionalLight
          position={[-12, 24, 8]}
          intensity={2.15}
          color="#FFF1D5"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
          shadow-camera-far={85}
          shadow-bias={-0.00025}
        />
        <pointLight position={[0, 7, 0]} intensity={24} distance={28} color="#FFE2A6" />
        <pointLight position={[0, 6, -30]} intensity={34} distance={32} color="#FFF0D0" />
        <pointLight position={[0, 6, 28]} intensity={28} distance={26} color="#F2CF84" />
    </>
  )
}

export function MuseumScene() {
  const roomId = useMuseumStore((state) => state.room)
  const room = roomById(roomId)
  // In the open space the avatar rig owns the camera and the segment brings its own sun.
  const walking = isWalkingRoom(roomId)

  return (
    <>
      <color attach="background" args={['#DCE3DA']} />
      <fog attach="fog" args={['#DCE3DA', 52, 125]} />
      {!walking && <HallLighting />}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.63, 0]} receiveShadow>
        <circleGeometry args={[180, 64]} />
        <meshStandardMaterial color="#C9C1B1" roughness={0.95} />
      </mesh>

      <Suspense fallback={null}>
        <ArchitectureModel file="central-hall.glb" />
        <TimelineSculpture />
      </Suspense>
      <Suspense key={roomId} fallback={null}>
        <Destination room={room} />
        <SceneReadiness />
      </Suspense>
      <OliveTrees openSpace={walking} />
      <RoomHotspots />
      {!walking && <CameraDirector />}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.38} luminanceThreshold={1.05} luminanceSmoothing={0.35} />
        <Vignette eskil={false} offset={0.18} darkness={0.24} />
      </EffectComposer>
    </>
  )
}
