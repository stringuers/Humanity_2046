/**
 * World progression + interaction state (WORLD CONTRACT v1, UI-facing).
 *
 * High-frequency player motion lives in engine/walk (mutable simulation + 10 Hz snapshot via
 * useWalkingRuntime). This store holds only low-frequency facts: what the visitor has visited,
 * discovered and is inspecting, plus the world map once validated. Antigravity binds UI here.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { WorldMap } from './worldContract'
import { isWorldYear } from './worldContract'

export type CameraMode = 'follow' | 'inspect'
export type WorldEvent =
  | { type: 'year-entered'; year: number; previous: number | null }
  | { type: 'domain-entered'; domain: string | null; previous: string | null }
  | { type: 'crossed-2026'; direction: 'future' | 'past' }
  | { type: 'exhibit-nearby'; exhibitId: string | null }
  | { type: 'exhibit-discovered'; exhibitId: string }
  | { type: 'exhibit-inspected'; exhibitId: string }
  | { type: 'inspection-closed'; exhibitId: string }

interface WorldState {
  map: WorldMap | null
  /** Active exhibit in inspection mode (camera framed on it, movement paused). */
  inspecting: string | null
  cameraMode: CameraMode
  visitedYears: number[]
  discoveredExhibits: string[]
  inspectedExhibits: string[]
  setMap: (map: WorldMap | null) => void
  inspect: (exhibitId: string) => void
  closeInspection: () => void
  markYearVisited: (year: number) => void
  markDiscovered: (exhibitId: string) => void
}

const listeners = new Set<(event: WorldEvent) => void>()
/** Subscribe to discrete world events (proximity, discovery, chronology). Returns unsubscribe. */
export function onWorldEvent(listener: (event: WorldEvent) => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function emitWorldEvent(event: WorldEvent) {
  listeners.forEach((listener) => {
    try { listener(event) } catch (error) { console.error('world event listener failed', error) }
  })
}

const ids = (value: unknown) => Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string' && /^[a-z0-9-]{1,80}$/.test(v)))] : []

export const useWorldStore = create<WorldState>()(
  persist(
    (set, get) => ({
      map: null,
      inspecting: null,
      cameraMode: 'follow',
      visitedYears: [],
      discoveredExhibits: [],
      inspectedExhibits: [],
      setMap: (map) => set({ map }),
      inspect: (exhibitId) => {
        const state = get()
        if (state.inspecting === exhibitId) return
        set({
          inspecting: exhibitId, cameraMode: 'inspect',
          inspectedExhibits: state.inspectedExhibits.includes(exhibitId) ? state.inspectedExhibits : [...state.inspectedExhibits, exhibitId],
        })
        emitWorldEvent({ type: 'exhibit-inspected', exhibitId })
      },
      closeInspection: () => {
        const current = get().inspecting
        if (!current) return
        set({ inspecting: null, cameraMode: 'follow' })
        emitWorldEvent({ type: 'inspection-closed', exhibitId: current })
      },
      markYearVisited: (year) => {
        if (!isWorldYear(year) || get().visitedYears.includes(year)) return
        set((s) => ({ visitedYears: [...s.visitedYears, year].sort((a, b) => a - b) }))
      },
      markDiscovered: (exhibitId) => {
        if (get().discoveredExhibits.includes(exhibitId)) return
        set((s) => ({ discoveredExhibits: [...s.discoveredExhibits, exhibitId] }))
        emitWorldEvent({ type: 'exhibit-discovered', exhibitId })
      },
    }),
    {
      name: 'humanity-2046-world-v1',
      partialize: (s) => ({ visitedYears: s.visitedYears, discoveredExhibits: s.discoveredExhibits, inspectedExhibits: s.inspectedExhibits }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<WorldState> | undefined
        return {
          ...current,
          visitedYears: Array.isArray(saved?.visitedYears) ? [...new Set(saved.visitedYears.filter(isWorldYear))].sort((a, b) => a - b) : [],
          discoveredExhibits: ids(saved?.discoveredExhibits),
          inspectedExhibits: ids(saved?.inspectedExhibits),
        }
      },
    },
  ),
)
