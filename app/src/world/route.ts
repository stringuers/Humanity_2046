/**
 * Destination routes over the resident walk world: 8-connected A* on a coarse grid of
 * cells where the avatar's full footprint can stand (same canStand test the controller
 * uses), then line-of-sight smoothing. Pure and deterministic; no React or three.js.
 */
import { canStand, type Point2, type WalkWorld } from '@/engine/walk/worldLayout'

export interface RouteGrid {
  world: WalkWorld
  cell: number
  minX: number
  minZ: number
  nx: number
  nz: number
  free: Uint8Array
}

const MAX_CELLS = 250_000

export function buildRouteGrid(world: WalkWorld, cell = 0.4): RouteGrid {
  if (!world.surfaces.length) throw new Error('Route grid needs a resident walk world')
  const minX = Math.min(...world.surfaces.map((s) => s.minX)), maxX = Math.max(...world.surfaces.map((s) => s.maxX))
  const minZ = Math.min(...world.surfaces.map((s) => s.minZ)), maxZ = Math.max(...world.surfaces.map((s) => s.maxZ))
  const nx = Math.ceil((maxX - minX) / cell) + 1, nz = Math.ceil((maxZ - minZ) / cell) + 1
  if (nx * nz > MAX_CELLS) throw new Error('Route grid exceeds its cell budget')
  const free = new Uint8Array(nx * nz)
  for (let i = 0; i < nx; i += 1) for (let j = 0; j < nz; j += 1) {
    free[i * nz + j] = canStand(world, { x: minX + i * cell, z: minZ + j * cell }) ? 1 : 0
  }
  return { world, cell, minX, minZ, nx, nz, free }
}

const toCell = (g: RouteGrid, p: Point2) => [Math.round((p.x - g.minX) / g.cell), Math.round((p.z - g.minZ) / g.cell)] as const
const toPoint = (g: RouteGrid, i: number, j: number): Point2 => ({ x: g.minX + i * g.cell, z: g.minZ + j * g.cell })
const isFree = (g: RouteGrid, i: number, j: number) => i >= 0 && j >= 0 && i < g.nx && j < g.nz && g.free[i * g.nz + j] === 1

function nearestFree(g: RouteGrid, p: Point2, maxRing = 8): [number, number] | null {
  const [ci, cj] = toCell(g, p)
  for (let r = 0; r <= maxRing; r += 1) {
    let best: [number, number] | null = null, bestD = Infinity
    for (let i = ci - r; i <= ci + r; i += 1) for (let j = cj - r; j <= cj + r; j += 1) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !isFree(g, i, j)) continue
      const q = toPoint(g, i, j), d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2
      if (d < bestD) { bestD = d; best = [i, j] }
    }
    if (best) return best
  }
  return null
}

/** True if the avatar can walk the straight segment (sampled at a quarter of its radius). */
export function clearLine(world: WalkWorld, a: Point2, b: Point2, step = 0.08): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step))
  for (let k = 1; k <= n; k += 1) {
    const t = k / n
    if (!canStand(world, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })) return false
  }
  return true
}

/** Waypoints from (excluding) start to goal, or null if unreachable. The goal snaps to the nearest standable cell. */
export function findRoute(g: RouteGrid, start: Point2, goal: Point2): Point2[] | null {
  const s = nearestFree(g, start, 3), t = nearestFree(g, goal)
  if (!s || !t) return null
  const N = g.nx * g.nz, startId = s[0] * g.nz + s[1], goalId = t[0] * g.nz + t[1]
  const gScore = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N)
  const h = (id: number) => { const i = Math.floor(id / g.nz), j = id % g.nz; const dx = Math.abs(i - t[0]), dz = Math.abs(j - t[1]); return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz) }
  // binary heap of [f, id]
  const heap: number[] = []
  const push = (f: number, id: number) => {
    heap.push(f, id); let c = heap.length / 2 - 1
    while (c > 0) { const p = (c - 1) >> 1; if (heap[2 * p] <= heap[2 * c]) break; [heap[2 * p], heap[2 * c]] = [heap[2 * c], heap[2 * p]]; [heap[2 * p + 1], heap[2 * c + 1]] = [heap[2 * c + 1], heap[2 * p + 1]]; c = p }
  }
  const pop = () => {
    const id = heap[1], lastF = heap[heap.length - 2], lastId = heap[heap.length - 1]
    heap.length -= 2
    if (heap.length) {
      heap[0] = lastF; heap[1] = lastId; let c = 0
      for (;;) {
        const l = 2 * c + 1, r = l + 1; let m = c
        if (2 * l < heap.length && heap[2 * l] < heap[2 * m]) m = l
        if (2 * r < heap.length && heap[2 * r] < heap[2 * m]) m = r
        if (m === c) break
        ;[heap[2 * m], heap[2 * c]] = [heap[2 * c], heap[2 * m]]; [heap[2 * m + 1], heap[2 * c + 1]] = [heap[2 * c + 1], heap[2 * m + 1]]; c = m
      }
    }
    return id
  }
  gScore[startId] = 0; push(h(startId), startId)
  let found = false
  while (heap.length) {
    const id = pop()
    if (closed[id]) continue
    closed[id] = 1
    if (id === goalId) { found = true; break }
    const i = Math.floor(id / g.nz), j = id % g.nz
    for (let di = -1; di <= 1; di += 1) for (let dj = -1; dj <= 1; dj += 1) {
      if (!di && !dj) continue
      const ni = i + di, nj = j + dj
      if (!isFree(g, ni, nj)) continue
      if (di && dj && (!isFree(g, i + di, j) || !isFree(g, i, j + dj))) continue // no corner cutting
      const nid = ni * g.nz + nj, cost = gScore[id] + (di && dj ? Math.SQRT2 : 1)
      if (cost < gScore[nid]) { gScore[nid] = cost; came[nid] = id; push(cost + h(nid), nid) }
    }
  }
  if (!found) return null
  const cells: number[] = []
  for (let id = goalId; id !== -1; id = came[id]) cells.push(id)
  cells.reverse()
  const raw = cells.map((id) => toPoint(g, Math.floor(id / g.nz), id % g.nz))
  // Greedy string-pull: extend each straight leg while it stays walkable (linear in path length).
  const path: Point2[] = []
  let from = start, k = 0
  while (k < raw.length) {
    let far = k
    while (far + 1 < raw.length && clearLine(g.world, from, raw[far + 1], 0.12)) far += 1
    path.push(raw[far]); from = raw[far]; k = far + 1
  }
  return path
}
