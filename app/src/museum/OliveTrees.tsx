import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { useEffectiveReducedMotion } from '@/hooks/useReducedMotion'

type OliveRoot = THREE.Group & { dispose?: () => Promise<void> }
type OliveModule = {
  createAsset: (
    three: typeof THREE,
    options: { states: 'lazy'; sharedResources: boolean },
  ) => Promise<OliveRoot>
}

const placements: Array<{ position: [number, number, number]; scale: number; yaw: number }> = [
  { position: [-9, 0.55, -4], scale: 0.78, yaw: 0.2 },
  { position: [9, 0.55, -4], scale: 0.82, yaw: 1.5 },
  { position: [-9, 0.55, 5], scale: 0.7, yaw: 2.4 },
  { position: [9, 0.55, 5], scale: 0.76, yaw: 3.1 },
  { position: [-7.1, 0.45, -41], scale: 0.62, yaw: 0.9 },
  { position: [7.1, 0.45, -18], scale: 0.66, yaw: 2.8 },
  { position: [-8.2, 0.5, 30], scale: 0.72, yaw: 1.9 },
  { position: [8.2, 0.5, 30], scale: 0.68, yaw: 0.4 },
]

export function OliveTrees() {
  const [asset, setAsset] = useState<OliveRoot | null>(null)
  const reducedMotion = useEffectiveReducedMotion()

  useEffect(() => {
    let live = true
    let loaded: OliveRoot | null = null
    const url = new URL(`${import.meta.env.BASE_URL}models/olive/asset.mjs`, window.location.href).href
    import(/* @vite-ignore */ url)
      .then((module: OliveModule) => module.createAsset(THREE, { states: 'lazy', sharedResources: true }))
      .then((root) => {
        if (!live) {
          void root.dispose?.()
          return
        }
        loaded = root
        root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true
            object.receiveShadow = true
          }
        })
        setAsset(root)
      })
      .catch((error) => console.warn('Vegetation could not be loaded; architectural planters remain.', error))
    return () => {
      live = false
      if (loaded) void loaded.dispose?.()
    }
  }, [])

  const clones = useMemo(() => placements.map(() => asset?.clone(true) ?? null), [asset])

  return (
    <group name="Biophilic_Olive_Groves">
      {placements.map((placement, index) => (
        <group
          key={index}
          position={placement.position}
          rotation={[0, placement.yaw + (reducedMotion ? 0 : 0.03), 0]}
          scale={placement.scale}
        >
          <mesh position={[0, -0.1, 0]} receiveShadow castShadow>
            <cylinderGeometry args={[0.72, 0.56, 0.8, 24]} />
            <meshStandardMaterial color="#29483a" roughness={0.55} metalness={0.08} />
          </mesh>
          <mesh position={[0, 0.32, 0]} receiveShadow>
            <cylinderGeometry args={[0.76, 0.76, 0.12, 24]} />
            <meshStandardMaterial color="#C4A46C" roughness={0.32} metalness={0.72} />
          </mesh>
          {clones[index] && <primitive object={clones[index]} />}
        </group>
      ))}
    </group>
  )
}
