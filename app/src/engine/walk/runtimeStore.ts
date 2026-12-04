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
}
export interface WalkingRuntimeStore {
  readonly input: InputActions
  getSnapshot: () => WalkingRuntimeSnapshot
  subscribe: (listener: () => void) => () => void
  setLoading: (loading: WalkingLoadState, error?: string | null) => void
  publish: (player: PlayerState, nearbyId: string | null, timeSeconds: number, paused?: boolean, force?: boolean) => void
  claim: (owner: symbol) => void
  isOwner: (owner: symbol) => boolean
  release: (owner: symbol) => void
  /** Queues secondary accessible travel; the active rig validates the destination. */
  requestRelocation: (destination: Point2) => boolean
  consumeRelocation: () => Point2 | null
}
const initialSnapshot = (): WalkingRuntimeSnapshot => ({
  position: null, year: null, domain: null, nearbyId: null,
  loading: 'idle', error: null, grounded: false, speed: 0, locomotion: 'idle', paused: true,
})

/** React observes a small 10 Hz snapshot; the mutable player never lives here. */
export function createWalkingRuntimeStore(): WalkingRuntimeStore {
  let snapshot = initialSnapshot(), owner: symbol | null = null, lastPublish = -Infinity
  let relocation: Point2 | null = null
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
    publish(player, nearbyId, timeSeconds, paused = false, force = false) {
      if (!Number.isFinite(timeSeconds) || ![player.x, player.y, player.z, player.speed].every(Number.isFinite)) return
      if (!force && timeSeconds >= lastPublish && timeSeconds - lastPublish < 0.1 - 1e-8) return
      lastPublish = timeSeconds
      const p = snapshot.position
      if (!force && p?.x === player.x && p.y === player.y && p.z === player.z && snapshot.year === player.year
        && snapshot.domain === player.domain && snapshot.nearbyId === nearbyId && snapshot.grounded === player.grounded
        && snapshot.speed === player.speed && snapshot.locomotion === player.locomotion && snapshot.paused === paused) return
      emit({ ...snapshot, position: { x: player.x, y: player.y, z: player.z }, year: player.year,
        domain: player.domain, nearbyId, grounded: player.grounded, speed: player.speed, locomotion: player.locomotion, paused })
    },
    claim(token) {
      if (owner !== null && owner !== token) throw new Error('A walking rig already owns the player and camera')
      owner = token; lastPublish = -Infinity; relocation = null; input.clear()
    },
    isOwner: (token) => owner === token,
    release(token) {
      if (owner !== token) return
      owner = null; relocation = null; input.clear(); lastPublish = -Infinity
      if (snapshot.loading !== 'error') emit(initialSnapshot())
    },
    requestRelocation(destination) {
      if (![destination.x, destination.z].every(Number.isFinite)) return false
      relocation = { x: destination.x, z: destination.z }; input.clear(); return true
    },
    consumeRelocation() { const next = relocation; relocation = null; return next },
  }
}

export const walkingRuntimeStore = createWalkingRuntimeStore()
export function useWalkingRuntime(store: WalkingRuntimeStore = walkingRuntimeStore): WalkingRuntimeSnapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
