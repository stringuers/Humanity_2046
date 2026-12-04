/** Meter-based, Y-up walk geometry. All chronology comes from validated asset metadata. */
export interface Point2 { x: number; z: number }
export interface Point3 extends Point2 { y: number }
export interface WalkableRect { id: string; minX: number; maxX: number; minZ: number; maxZ: number }
export interface Domain { id: string; title: string; centerZ: number; halfWidth: number; themes: readonly string[] }
export interface FloorBoundary { a: Point2; b: Point2; outward: Point2 }
interface ObstacleBase { id: string; bottom: number; top: number }
export interface CircleObstacle extends ObstacleBase { kind: 'circle'; x: number; z: number; radius: number }
export interface BoxObstacle extends ObstacleBase { kind: 'box'; minX: number; maxX: number; minZ: number; maxZ: number }
export type Obstacle = CircleObstacle | BoxObstacle
export interface Chronology {
  axis: '+x'; firstYear: number; lastYear: number; yearNow: number
  metersPerYear: number; originX: number; hysteresis: number
}
export interface WalkWorld {
  id: string; resident: boolean; chronology: Chronology; floorY: number
  surfaces: readonly WalkableRect[]; boundaries: readonly FloorBoundary[]
  domains: readonly Domain[]; obstacles: readonly Obstacle[]; cameraObstacles: readonly Obstacle[]
  anchors: Readonly<Record<string, Point3>>; spawn: Point3
}
export const FIRST_YEAR = 2006
export const LAST_YEAR = 2046
export const PLAYER_RADIUS = 0.3
export const YEAR_HYSTERESIS = 0.15
export const DOMAIN_HYSTERESIS = 0.2
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export function yearToX(year: number, chronology: Chronology): number {
  if (!Number.isInteger(year) || year < chronology.firstYear || year > chronology.lastYear) throw new RangeError('Year is outside the museum chronology')
  return chronology.originX + (year - chronology.yearNow) * chronology.metersPerYear
}
export function annualMarkersFor(chronology: Chronology): { year: number; x: number }[] {
  return Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, index) => {
    const year = FIRST_YEAR + index
    return { year, x: yearToX(year, chronology) }
  })
}
/** Only resolved avatar X is accepted: camera rotation cannot change the year. */
export function yearAtX(x: number, chronology: Chronology, previous?: number | null): number {
  const validPrevious = typeof previous === 'number' && Number.isInteger(previous) && previous >= chronology.firstYear && previous <= chronology.lastYear
  if (!Number.isFinite(x)) return validPrevious ? previous : chronology.firstYear
  const offset = (x - chronology.originX) / chronology.metersPerYear
  if (!validPrevious) return clamp(chronology.yearNow + Math.round(offset), chronology.firstYear, chronology.lastYear)
  let year = previous
  while (year < chronology.lastYear && x > yearToX(year, chronology) + chronology.metersPerYear / 2 + chronology.hysteresis) year += 1
  while (year > chronology.firstYear && x < yearToX(year, chronology) - chronology.metersPerYear / 2 - chronology.hysteresis) year -= 1
  return year
}
/** null identifies connecting space; a domain is not inferred from camera orientation. */
export function domainAtZ(z: number, domains: readonly Domain[], previous: string | null = null): string | null {
  if (!Number.isFinite(z)) return null
  const current = domains.find((domain) => domain.id === previous)
  if (current && Math.abs(z - current.centerZ) <= current.halfWidth + DOMAIN_HYSTERESIS) return current.id
  return domains.find((domain) => Math.abs(z - domain.centerZ) <= domain.halfWidth - Math.min(DOMAIN_HYSTERESIS, domain.halfWidth / 2))?.id ?? null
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
    obstacle.top <= world.floorY || obstacle.bottom >= world.floorY + height || !overlapsObstacle(p, radius, obstacle)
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

