import { useSyncExternalStore } from 'react'
import { createInputActions, type InputActions } from './input'
import type { PlayerState } from './simulation'
import type { Point2, Point3 } from './worldLayout'

export type WalkingLoadState = 'idle' | 'loading' | 'ready' | 'error'
export interface WalkingRuntimeSnapshot {
  position: Readonly<Point3> | null
  year: number | null
  domain: string | null
  nearbyId: string | null
  loading: WalkingLoadState
  error: string | null
  grounded: boolean
  speed: number
  locomotion: PlayerState['locomotion']
  paused: boolean
  /** Model-facing yaw (local +Z forward); 0 faces world +Z. */
  facingYaw: number
  /** Orbit yaw of the follow camera; 0 looks toward world -Z. For map orientation only. */
  cameraYaw: number
  cameraMode: 'follow' | 'inspect'
  /** True while a click-to-walk / destination route is being followed. */
  routeActive: boolean
}
export interface RuntimeView { cameraYaw: number; cameraMode: 'follow' | 'inspect'; routeActive: boolean }
export interface WalkingRuntimeStore {
  readonly input: InputActions
  getSnapshot: () => WalkingRuntimeSnapshot
  subscribe: (listener: () => void) => () => void
  setLoading: (loading: WalkingLoadState, error?: string | null) => void
  publish: (player: PlayerState, nearbyId: string | null, timeSeconds: number, paused?: boolean, force?: boolean, view?: RuntimeView) => void
  claim: (owner: symbol) => void
  isOwner: (owner: symbol) => boolean
  release: (owner: symbol) => void
  /** Queues secondary accessible travel; the active rig validates the destination. */
  requestRelocation: (destination: Point2) => boolean
  consumeRelocation: () => Point2 | null
  /** Queues an autopilot route (waypoints, world metres); an empty array cancels it. */
  requestRoute: (waypoints: readonly Point2[]) => boolean
  consumeRoute: () => Point2[] | null
}
const initialSnapshot = (): WalkingRuntimeSnapshot => ({
  position: null, year: null, domain: null, nearbyId: null,
  loading: 'idle', error: null, grounded: false, speed: 0, locomotion: 'idle', paused: true,
  facingYaw: 0, cameraYaw: 0, cameraMode: 'follow', routeActive: false,
})

/** React observes a small 10 Hz snapshot; the mutable player never lives here. */
export function createWalkingRuntimeStore(): WalkingRuntimeStore {
  let snapshot = initialSnapshot(), owner: symbol | null = null, lastPublish = -Infinity
  let relocation: Point2 | null = null
  let route: Point2[] | null = null
  const input = createInputActions(), listeners = new Set<() => void>()
  const emit = (next: WalkingRuntimeSnapshot) => { snapshot = next; listeners.forEach((listener) => listener()) }
  return {
    input,
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener) } },
    setLoading(loading, error = null) {
      if (snapshot.loading === loading && snapshot.error === error) return
      emit({ ...snapshot, loading, error, paused: loading !== 'ready' || snapshot.paused })
    },
    publish(player, nearbyId, timeSeconds, paused = false, force = false, view) {
      if (!Number.isFinite(timeSeconds) || ![player.x, player.y, player.z, player.speed].every(Number.isFinite)) return
      if (!force && timeSeconds >= lastPublish && timeSeconds - lastPublish < 0.1 - 1e-8) return
      lastPublish = timeSeconds
      const p = snapshot.position
      if (!force && p?.x === player.x && p.y === player.y && p.z === player.z && snapshot.year === player.year
        && snapshot.domain === player.domain && snapshot.nearbyId === nearbyId && snapshot.grounded === player.grounded
        && snapshot.speed === player.speed && snapshot.locomotion === player.locomotion && snapshot.paused === paused
        && snapshot.facingYaw === player.facingYaw && (!view || (snapshot.cameraYaw === view.cameraYaw
          && snapshot.cameraMode === view.cameraMode && snapshot.routeActive === view.routeActive))) return
      emit({ ...snapshot, position: { x: player.x, y: player.y, z: player.z }, year: player.year,
        domain: player.domain, nearbyId, grounded: player.grounded, speed: player.speed, locomotion: player.locomotion, paused,
        facingYaw: player.facingYaw, ...(view ? { cameraYaw: view.cameraYaw, cameraMode: view.cameraMode, routeActive: view.routeActive } : {}) })
    },
    claim(token) {
      if (owner !== null && owner !== token) throw new Error('A walking rig already owns the player and camera')
      owner = token; lastPublish = -Infinity; relocation = null; route = null; input.clear()
    },
    isOwner: (token) => owner === token,
    release(token) {
      if (owner !== token) return
      owner = null; relocation = null; route = null; input.clear(); lastPublish = -Infinity
      if (snapshot.loading !== 'error') emit(initialSnapshot())
    },
    requestRelocation(destination) {
      if (![destination.x, destination.z].every(Number.isFinite)) return false
      relocation = { x: destination.x, z: destination.z }; input.clear(); return true
    },
    consumeRelocation() { const next = relocation; relocation = null; return next },
    requestRoute(waypoints) {
      if (waypoints.length > 512 || !waypoints.every((p) => Number.isFinite(p.x) && Number.isFinite(p.z))) return false
      route = waypoints.map((p) => ({ x: p.x, z: p.z })); return true
    },
    consumeRoute() { const next = route; route = null; return next },
  }
}

export const walkingRuntimeStore = createWalkingRuntimeStore()
export function useWalkingRuntime(store: WalkingRuntimeStore = walkingRuntimeStore): WalkingRuntimeSnapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
