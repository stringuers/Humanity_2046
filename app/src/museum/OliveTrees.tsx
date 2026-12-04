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

// Hall trees stand in the Blender-built planters (PLANTER_OLIVE_0n anchors in central-hall.glb,
// planter angles in build_central_hall.py). Blender polar (r, angle) maps to runtime (x, y, -z).
const PLANTER_RADIUS = 8.5
const PLANTER_SOIL_Y = 0.76
const planter = (angleDeg: number, scale: number, yaw: number) => {
  const a = (angleDeg * Math.PI) / 180
  return {
    position: [PLANTER_RADIUS * Math.cos(a), PLANTER_SOIL_Y, -PLANTER_RADIUS * Math.sin(a)] as [number, number, number],
    scale,
    yaw,
    pot: false,
  }
}

const placements: Array<{ position: [number, number, number]; scale: number; yaw: number; pot: boolean; legacyWalk?: boolean }> = [
  planter(27.5, 0.82, 0.2),
  planter(117.5, 0.78, 1.5),
  planter(237.5, 0.74, 2.4),
  planter(297.5, 0.8, 3.1),
  // Legacy Collection Walk pots: they stand inside the open-space footprint, so they are hidden there.
  { position: [-7.1, 0.45, -41], scale: 0.62, yaw: 0.9, pot: true, legacyWalk: true },
  { position: [7.1, 0.45, -18], scale: 0.66, yaw: 2.8, pot: true, legacyWalk: true },
  { position: [-8.2, 0.5, 30], scale: 0.72, yaw: 1.9, pot: true },
  { position: [8.2, 0.5, 30], scale: 0.68, yaw: 0.4, pot: true },
]

export function OliveTrees({ openSpace = false }: { openSpace?: boolean }) {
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
          visible={!(openSpace && placement.legacyWalk)}
        >
          {placement.pot && (
            <>
              <mesh position={[0, -0.1, 0]} receiveShadow castShadow>
                <cylinderGeometry args={[0.72, 0.56, 0.8, 24]} />
                <meshStandardMaterial color="#29483a" roughness={0.55} metalness={0.08} />
              </mesh>
              <mesh position={[0, 0.32, 0]} receiveShadow>
                <cylinderGeometry args={[0.76, 0.76, 0.12, 24]} />
                <meshStandardMaterial color="#C4A46C" roughness={0.32} metalness={0.72} />
              </mesh>
            </>
          )}
          {clones[index] && <primitive object={clones[index]} />}
        </group>
      ))}
    </group>
  )
}
