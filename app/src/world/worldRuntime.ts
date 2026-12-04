/**
 * Glue between the avatar simulation (engine/walk), world progression (worldStore) and the
 * legacy museum store. Turns the 10 Hz runtime snapshot into discrete world events.
 */
import { walkingRuntimeStore } from '@/engine/walk/runtimeStore'
import type { Point2, WalkWorld } from '@/engine/walk/worldLayout'
import { findRoute, type RouteGrid } from './route'
import { canStand } from '@/engine/walk/worldLayout'
import { getArtifact } from '@/data/artifacts'
import { useMuseumStore } from '@/store/museumStore'
import { CHRONOLOGY, DOMAINS, EXHIBIT_BINDINGS, isYearBuilt, xOfYear } from './worldContract'
import { emitWorldEvent, useWorldStore } from './worldStore'

/** Single interaction entry point for keyboard (E), HUD buttons and touch. */
export function interactWith(id: string) {
  const binding = EXHIBIT_BINDINGS.find((b) => b.exhibitId === id)
  if (!binding) return // challenge entrances are informational until official briefs exist
  const world = useWorldStore.getState()
  world.markDiscovered(id)
  world.inspect(id)
  // Legacy catalogue exhibits open the existing (Antigravity) artifact notice.
  if (binding.source === 'legacy' && getArtifact(id)) useMuseumStore.getState().openArtifact(id)
}

export function closeInspection() {
  const id = useWorldStore.getState().inspecting
  useWorldStore.getState().closeInspection()
  const museum = useMuseumStore.getState()
  if (id && museum.selectedArtifact === id) museum.closeArtifact()
}

/** Accessible secondary travel to a built year, in the visitor's current domain when possible. */
export function relocateToYear(year: number, world: WalkWorld): boolean {
  if (!isYearBuilt(year)) return false
  const domain = walkingRuntimeStore.getSnapshot().domain
  const band = DOMAINS.find((d) => d.id === domain)?.band ?? 'D2'
  const candidates = [world.anchors[`NAV_${band}_${year}`], ...DOMAINS.map((d) => world.anchors[`NAV_${d.band}_${year}`])]
    .filter((p): p is NonNullable<typeof p> => !!p)
  if (year === CHRONOLOGY.originYear) {
    const d = world.domains.find((x) => x.id === domain) ?? world.domains[Math.floor(world.domains.length / 2)]
    if (d) candidates.unshift({ x: xOfYear(year), y: 0, z: d.centerZ })
  }
  const destination = candidates.find((p) => canStand(world, p))
  return destination ? walkingRuntimeStore.requestRelocation(destination) : false
}

/** Subscribes to the runtime snapshot; returns an unsubscribe function. */
export function startWorldBridge(world: WalkWorld): () => void {
  let year: number | null = null, domain: string | null = null, nearby: string | null = null
  const bound = new Set(EXHIBIT_BINDINGS.map((b) => b.exhibitId))
  const onSnapshot = () => {
    const s = walkingRuntimeStore.getSnapshot()
    if (s.loading !== 'ready' || !s.position) return
    const store = useWorldStore.getState()
    if (s.year !== null && s.year !== year) {
      const previous = year
      year = s.year
      store.markYearVisited(s.year)
      emitWorldEvent({ type: 'year-entered', year: s.year, previous })
      if (previous !== null && (previous <= 2026) !== (s.year <= 2026)) emitWorldEvent({ type: 'crossed-2026', direction: s.year > 2026 ? 'future' : 'past' })
    }
    if (s.domain !== domain) {
      const previous = domain
      domain = s.domain
      emitWorldEvent({ type: 'domain-entered', domain: s.domain, previous })
    }
    if (s.nearbyId !== nearby) {
      nearby = s.nearbyId
      emitWorldEvent({ type: 'exhibit-nearby', exhibitId: nearby })
      if (nearby && bound.has(nearby)) store.markDiscovered(nearby)
    }
  }
  const unsubscribe = walkingRuntimeStore.subscribe(onSnapshot)
  // Closing the legacy artifact notice ends its inspection framing.
  const unsubscribeMuseum = useMuseumStore.subscribe((state, previous) => {
    const inspecting = useWorldStore.getState().inspecting
    if (previous.selectedArtifact && !state.selectedArtifact && inspecting === previous.selectedArtifact) useWorldStore.getState().closeInspection()
  })
  if (new URLSearchParams(window.location.search).has('qa')) {
    window.__WORLD_QA__ = {
      ...(window.__WORLD_QA__ ?? {}),
      snapshot: () => walkingRuntimeStore.getSnapshot(),
      world: () => ({ ...useWorldStore.getState(), map: undefined }),
      setKey: (code: string, down: boolean) => walkingRuntimeStore.input.setKey(code, down),
      routeTo: (x: number, z: number) => requestRouteTo({ x, z }),
      canStand: (x: number, z: number) => canStand(world, { x, z }),
      interact: (id: string) => interactWith(id),
      close: () => closeInspection(),
    }
  }
  return () => { unsubscribe(); unsubscribeMuseum() }
}

let activeRouteGrid: RouteGrid | null = null
/** Registered by the resident world; `expected` guards against clearing a newer grid. */
export function setActiveRouteGrid(grid: RouteGrid | null, expected?: RouteGrid) {
  if (grid === null && expected && activeRouteGrid !== expected) return
  activeRouteGrid = grid
}
/** Destination route for the avatar (click-to-walk, minimap). False if unreachable or not walking. */
export function requestRouteTo(goal: Point2): boolean {
  const p = walkingRuntimeStore.getSnapshot().position
  if (!activeRouteGrid || !p || !Number.isFinite(goal.x) || !Number.isFinite(goal.z)) return false
  const route = findRoute(activeRouteGrid, p, goal)
  return route ? walkingRuntimeStore.requestRoute(route) : false
}
