/** Draft world contract. Metres, right-handed Y-up; chronology increases along +X. */
export interface Point2 { x: number; z: number }
export interface Point3 extends Point2 { y: number }
export interface WalkableRect { id: string; minX: number; maxX: number; minZ: number; maxZ: number }
export interface Domain { id: string; title: string; centerZ: number; halfWidth: number }
export interface FloorBoundary { a: Point2; b: Point2; outward: Point2 }
interface ObstacleBase { id: string; bottom: number; top: number }
export interface CircleObstacle extends ObstacleBase { kind: 'circle'; x: number; z: number; radius: number }
export interface BoxObstacle extends ObstacleBase { kind: 'box'; minX: number; maxX: number; minZ: number; maxZ: number }
export type Obstacle = CircleObstacle | BoxObstacle
export interface WalkWorld {
  surfaces: readonly WalkableRect[]
  boundaries: readonly FloorBoundary[]
  domains: readonly Domain[]
  obstacles: readonly Obstacle[]
  cameraObstacles: readonly Obstacle[]
  spawn: Point2
}

export const FIRST_YEAR = 2006
export const LAST_YEAR = 2046
export const METRES_PER_YEAR = 3
export const PLAYER_RADIUS = 0.3
export const YEAR_HYSTERESIS = 0.15
export const DOMAIN_HYSTERESIS = 0.2
export const annualMarkers = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => ({
  year: FIRST_YEAR + i,
  x: i * METRES_PER_YEAR,
}))

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const validYear = (n: number | null | undefined): n is number => Number.isInteger(n) && Number(n) >= FIRST_YEAR && Number(n) <= LAST_YEAR

/** Only player X is accepted: rotating a camera cannot change chronology. */
export function yearAtX(x: number, previous?: number | null): number {
  if (!Number.isFinite(x)) return validYear(previous) ? previous : FIRST_YEAR
  const xClamped = clamp(x, 0, (LAST_YEAR - FIRST_YEAR) * METRES_PER_YEAR)
  if (!validYear(previous)) return clamp(FIRST_YEAR + Math.round(xClamped / METRES_PER_YEAR), FIRST_YEAR, LAST_YEAR)
  let year = previous
  while (year < LAST_YEAR && xClamped > (year - FIRST_YEAR + 0.5) * METRES_PER_YEAR + YEAR_HYSTERESIS) year += 1
  while (year > FIRST_YEAR && xClamped < (year - FIRST_YEAR - 0.5) * METRES_PER_YEAR - YEAR_HYSTERESIS) year -= 1
  return year
}

/** null means the player is physically in a connecting passage. */
export function domainAtZ(z: number, domains: readonly Domain[], previous: string | null = null): string | null {
  if (!Number.isFinite(z)) return null
  const current = domains.find((domain) => domain.id === previous)
  if (current && Math.abs(z - current.centerZ) <= current.halfWidth + DOMAIN_HYSTERESIS) return current.id
  return domains.find((domain) => Math.abs(z - domain.centerZ) <= domain.halfWidth - DOMAIN_HYSTERESIS)?.id ?? null
}

export function containsPoint(rect: WalkableRect, p: Point2): boolean {
  return p.x >= rect.minX && p.x <= rect.maxX && p.z >= rect.minZ && p.z <= rect.maxZ
}

/** Exact exterior edges of an axis-aligned rectangle union, including concave joins. */
export function buildFloorBoundaries(surfaces: readonly WalkableRect[]): FloorBoundary[] {
  const xs = [...new Set(surfaces.flatMap((r) => [r.minX, r.maxX]))].sort((a, b) => a - b)
  const zs = [...new Set(surfaces.flatMap((r) => [r.minZ, r.maxZ]))].sort((a, b) => a - b)
  const cells: boolean[][] = []
  for (let xi = 0; xi < xs.length - 1; xi += 1) {
    cells[xi] = []
    for (let zi = 0; zi < zs.length - 1; zi += 1) {
      const center = { x: (xs[xi] + xs[xi + 1]) / 2, z: (zs[zi] + zs[zi + 1]) / 2 }
      cells[xi][zi] = surfaces.some((rect) => containsPoint(rect, center))
    }
  }
  const boundaries: FloorBoundary[] = []
  for (let xi = 0; xi < xs.length - 1; xi += 1) {
    for (let zi = 0; zi < zs.length - 1; zi += 1) {
      if (!cells[xi][zi]) continue
      const left = xs[xi], right = xs[xi + 1], near = zs[zi], far = zs[zi + 1]
      if (!cells[xi - 1]?.[zi]) boundaries.push({ a: { x: left, z: near }, b: { x: left, z: far }, outward: { x: -1, z: 0 } })
      if (!cells[xi + 1]?.[zi]) boundaries.push({ a: { x: right, z: near }, b: { x: right, z: far }, outward: { x: 1, z: 0 } })
      if (!cells[xi]?.[zi - 1]) boundaries.push({ a: { x: left, z: near }, b: { x: right, z: near }, outward: { x: 0, z: -1 } })
      if (!cells[xi]?.[zi + 1]) boundaries.push({ a: { x: left, z: far }, b: { x: right, z: far }, outward: { x: 0, z: 1 } })
    }
  }
  return boundaries
}

export function distanceToSegmentSquared(p: Point2, a: Point2, b: Point2): number {
  const dx = b.x - a.x, dz = b.z - a.z
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSquared, 0, 1) : 0
  return (p.x - a.x - t * dx) ** 2 + (p.z - a.z - t * dz) ** 2
}

/** A circular footprint must fit the whole floor union, not just its centre/corners. */
export function hasFloor(world: WalkWorld, p: Point2, radius = PLAYER_RADIUS): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(radius) || radius < 0) return false
  if (!world.surfaces.some((rect) => containsPoint(rect, p))) return false
  return world.boundaries.every(({ a, b }) => distanceToSegmentSquared(p, a, b) + 1e-10 >= radius * radius)
}

export function overlapsObstacle(p: Point2, radius: number, obstacle: Obstacle): boolean {
  if (obstacle.kind === 'circle') return (p.x - obstacle.x) ** 2 + (p.z - obstacle.z) ** 2 < (radius + obstacle.radius) ** 2 - 1e-10
  const x = clamp(p.x, obstacle.minX, obstacle.maxX), z = clamp(p.z, obstacle.minZ, obstacle.maxZ)
  return (p.x - x) ** 2 + (p.z - z) ** 2 < radius * radius - 1e-10
}

export function canStand(world: WalkWorld, p: Point2, radius = PLAYER_RADIUS, height = 1.75): boolean {
  return hasFloor(world, p, radius) && world.obstacles.every((obstacle) => (
    obstacle.top <= 0 || obstacle.bottom >= height || !overlapsObstacle(p, radius, obstacle)
  ))
}

type Interval = [number, number]
function slabInterval(origin: number, delta: number, min: number, max: number): Interval | null {
  if (Math.abs(delta) < 1e-12) return origin >= min && origin <= max ? [0, 1] : null
  const a = (min - origin) / delta, b = (max - origin) / delta
  const enter = Math.max(0, Math.min(a, b)), exit = Math.min(1, Math.max(a, b))
  return enter <= exit ? [enter, exit] : null
}
function intersectIntervals(a: Interval | null, b: Interval | null): Interval | null {
  if (!a || !b) return null
  const enter = Math.max(a[0], b[0]), exit = Math.min(a[1], b[1])
  return enter <= exit ? [enter, exit] : null
}
function circleInterval(from: Point2, to: Point2, obstacle: CircleObstacle, clearance: number): Interval | null {
  const dx = to.x - from.x, dz = to.z - from.z, ox = from.x - obstacle.x, oz = from.z - obstacle.z
  const a = dx * dx + dz * dz, radius = obstacle.radius + clearance
  const c = ox * ox + oz * oz - radius * radius
  if (a < 1e-12) return c <= 0 ? [0, 1] : null
  const b = 2 * (ox * dx + oz * dz), discriminant = b * b - 4 * a * c
  if (discriminant < 0) return null
  const root = Math.sqrt(discriminant)
  const enter = Math.max(0, (-b - root) / (2 * a)), exit = Math.min(1, (-b + root) / (2 * a))
  return enter <= exit ? [enter, exit] : null
}

/** First obstruction fraction along a 3D segment; null means unobstructed. */
export function firstObstruction(from: Point3, to: Point3, obstacles: readonly Obstacle[], clearance = 0.2): number | null {
  if (![from.x, from.y, from.z, to.x, to.y, to.z, clearance].every(Number.isFinite) || clearance < 0) return 0
  let nearest: number | null = null
  for (const obstacle of obstacles) {
    const horizontal = obstacle.kind === 'circle'
      ? circleInterval(from, to, obstacle, clearance)
      : intersectIntervals(
        slabInterval(from.x, to.x - from.x, obstacle.minX - clearance, obstacle.maxX + clearance),
        slabInterval(from.z, to.z - from.z, obstacle.minZ - clearance, obstacle.maxZ + clearance),
      )
    const overlap = intersectIntervals(horizontal, slabInterval(from.y, to.y - from.y, obstacle.bottom - clearance, obstacle.top + clearance))
    if (overlap && (nearest === null || overlap[0] < nearest)) nearest = overlap[0]
  }
  return nearest
}

export const domains: readonly Domain[] = [
  { id: 'health', title: 'Health & Medicine', centerZ: -12, halfWidth: 4 },
  { id: 'ai', title: 'Artificial Intelligence & Human Capability', centerZ: 0, halfWidth: 4 },
  { id: 'space', title: 'Space Exploration', centerZ: 12, halfWidth: 4 },
]
export const passageXs = [0, 30, 60, 90, 120] as const
export const walkableSurfaces: readonly WalkableRect[] = [
  ...domains.map((d) => ({ id: `floor-${d.id}`, minX: 0, maxX: 120, minZ: d.centerZ - d.halfWidth, maxZ: d.centerZ + d.halfWidth })),
  ...passageXs.map((x) => ({ id: `passage-${x}`, minX: Math.max(0, x - 1.6), maxX: Math.min(120, x + 1.6), minZ: -12, maxZ: 12 })),
]
const boundaries = buildFloorBoundaries(walkableSurfaces)
const columns: CircleObstacle[] = domains.flatMap((domain) => [15, 45, 75, 105].flatMap((x) => [-2.8, 2.8].map((offset) => ({
  kind: 'circle' as const, id: `column-${domain.id}-${x}-${offset}`, x, z: domain.centerZ + offset, radius: 0.45, bottom: 0, top: 4.5,
}))))
/** Boundary walls extend outward, leaving the declared walkable floor dimensions intact. */
export const wallProxies: readonly BoxObstacle[] = boundaries.map(({ a, b, outward }, i) => ({
  kind: 'box', id: `boundary-wall-${i}`,
  minX: Math.min(a.x, b.x) + Math.min(0, outward.x * 0.22),
  maxX: Math.max(a.x, b.x) + Math.max(0, outward.x * 0.22),
  minZ: Math.min(a.z, b.z) + Math.min(0, outward.z * 0.22),
  maxZ: Math.max(a.z, b.z) + Math.max(0, outward.z * 0.22), bottom: 0, top: 3.2,
}))
export const world: WalkWorld = {
  surfaces: walkableSurfaces, boundaries, domains, obstacles: columns,
  cameraObstacles: [...wallProxies, ...columns], spawn: { x: 1, z: 0 },
}
