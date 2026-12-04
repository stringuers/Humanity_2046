import { buildFloorBoundaries, canStand, FIRST_YEAR, LAST_YEAR, YEAR_HYSTERESIS, type BoxObstacle, type Point3, type WalkWorld } from './worldLayout'

export interface NavigationMetadata {
  id: string
  version: string
  units: 'meters'
  frame: string
  chronology: { axis: '+x'; yearNow: number; metersPerYear: number; segmentYears: [number, number] }
  domains: { id: string; proposedName: string; proposedThemes: string[]; z: [number, number] }[]
  walkable: Record<string, { x: [number, number]; z: [number, number] }>
  colliders: { name: string; center: [number, number, number]; size: [number, number, number] }[]
  anchors: Record<string, [number, number, number]>
}

export class NavigationValidationError extends Error {
  readonly issues: readonly string[]
  constructor(issues: readonly string[]) {
    super(`Invalid museum navigation metadata: ${issues.join('; ')}`)
    this.issues = issues
    this.name = 'NavigationValidationError'
  }
}
type JsonRecord = Record<string, unknown>
const MAX_ITEMS = 4096
const MAX_COORDINATE = 100000
function record(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function name(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 160 && /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(value)
}
function text(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0 && value.length <= 1024 }
function finite(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= MAX_COORDINATE }
function vector(value: unknown): value is [number, number, number] { return Array.isArray(value) && value.length === 3 && value.every(finite) }
function interval(value: unknown): value is [number, number] {
  return Array.isArray(value) && value.length === 2 && value.every(finite) && value[1] > value[0]
}
function boundedEntries(value: unknown): value is JsonRecord { return record(value) && Object.keys(value).length > 0 && Object.keys(value).length <= MAX_ITEMS }

/** Validates the runtime-coordinate schema emitted by Claude's openspace exporter. */
export function parseNavigationMetadata(input: unknown): NavigationMetadata {
  const errors: string[] = []
  if (!record(input)) throw new NavigationValidationError(['root must be an object'])
  if (!name(input.id)) errors.push('id must be a stable asset identifier')
  if (!text(input.version)) errors.push('version must be a nonempty string')
  if (input.units !== 'meters') errors.push('units must be meters')
  if (!text(input.frame) || !/runtime/i.test(input.frame) || !/y-up/i.test(input.frame)) errors.push('frame must explicitly describe runtime Y-up coordinates')
  const chronology = input.chronology
  if (!record(chronology)) errors.push('chronology is required')
  else {
    if (chronology.axis !== '+x') errors.push('chronology.axis must be +x')
    if (!Number.isInteger(chronology.yearNow) || Number(chronology.yearNow) < FIRST_YEAR || Number(chronology.yearNow) > LAST_YEAR) errors.push('chronology.yearNow must be a museum year')
    if (!finite(chronology.metersPerYear) || chronology.metersPerYear < 0.5 || chronology.metersPerYear > 100) errors.push('chronology.metersPerYear must be between 0.5 and 100')
    if (!Array.isArray(chronology.segmentYears) || chronology.segmentYears.length !== 2
      || !chronology.segmentYears.every((year) => Number.isInteger(year) && year >= FIRST_YEAR && year <= LAST_YEAR)
      || chronology.segmentYears[1] < chronology.segmentYears[0]) errors.push('chronology.segmentYears must be an inclusive range within 2006–2046')
  }
  if (!Array.isArray(input.domains) || input.domains.length === 0 || input.domains.length > 10) errors.push('domains must contain 1–10 records')
  else {
    const ids = new Set<string>()
    const spans: [number, number][] = []
    for (const [i, domain] of input.domains.entries()) {
      if (!record(domain) || !name(domain.id) || !text(domain.proposedName) || !interval(domain.z)
        || !Array.isArray(domain.proposedThemes) || domain.proposedThemes.length > 10
        || !domain.proposedThemes.every(name)) { errors.push(`domains[${i}] is malformed`); continue }
      if (ids.has(domain.id)) errors.push(`duplicate domain id ${domain.id}`)
      ids.add(domain.id)
      const span = domain.z
      if (spans.some(([min, max]) => span[0] < max && span[1] > min)) errors.push(`domains[${i}] overlaps another domain`)
      spans.push(span)
    }
  }
  if (!boundedEntries(input.walkable)) errors.push('walkable must be a nonempty, bounded rectangle map')
  else for (const [id, rect] of Object.entries(input.walkable)) {
    if (!name(id) || !record(rect) || !interval(rect.x) || !interval(rect.z)) errors.push(`walkable.${id} is malformed`)
  }
  if (!Array.isArray(input.colliders) || input.colliders.length > MAX_ITEMS) errors.push('colliders must be a bounded array')
  else {
    const names = new Set<string>()
    for (const [i, collider] of input.colliders.entries()) {
      if (!record(collider) || !name(collider.name) || !vector(collider.center) || !vector(collider.size)
        || !collider.size.every((dimension) => dimension > 0 && dimension <= 2000)) { errors.push(`colliders[${i}] is malformed`); continue }
      if (names.has(collider.name)) errors.push(`duplicate collider ${collider.name}`)
      names.add(collider.name)
    }
  }
  if (!boundedEntries(input.anchors)) errors.push('anchors must be a nonempty, bounded map')
  else {
    for (const [id, anchor] of Object.entries(input.anchors)) if (!name(id) || !vector(anchor)) errors.push(`anchors.${id} is malformed`)
    if (!vector(input.anchors.SPAWN_AVATAR)) errors.push('anchors.SPAWN_AVATAR is required')
    else if (Math.abs(input.anchors.SPAWN_AVATAR[1]) > 0.001) errors.push('SPAWN_AVATAR feet must be on local floor Y=0')
  }
  if (errors.length) throw new NavigationValidationError(errors)
  // Copy only the reviewed schema. Unknown descriptive exporter fields cannot become runtime options.
  const source = input as unknown as NavigationMetadata
  const pitch = source.chronology.metersPerYear
  const firstX = (source.chronology.segmentYears[0] - source.chronology.yearNow - 0.5) * pitch
  const lastX = (source.chronology.segmentYears[1] - source.chronology.yearNow + 0.5) * pitch
  if (Object.values(source.walkable).some((rect) => rect.x[0] < firstX - 0.001 || rect.x[1] > lastX + 0.001)) {
    throw new NavigationValidationError(['walkable floors extend beyond the declared resident segment years'])
  }
  return {
    id: source.id, version: source.version, units: 'meters', frame: source.frame,
    chronology: { axis: '+x', yearNow: source.chronology.yearNow, metersPerYear: source.chronology.metersPerYear, segmentYears: [...source.chronology.segmentYears] },
    domains: source.domains.map((domain) => ({ id: domain.id, proposedName: domain.proposedName, proposedThemes: [...domain.proposedThemes], z: [...domain.z] })),
    walkable: Object.fromEntries(Object.entries(source.walkable).map(([id, rect]) => [id, { x: [...rect.x], z: [...rect.z] }])),
    colliders: source.colliders.map((collider) => ({ name: collider.name, center: [...collider.center], size: [...collider.size] })),
    anchors: Object.fromEntries(Object.entries(source.anchors).map(([id, anchor]) => [id, [...anchor]])),
  }
}

export interface WorldPlacement {
  /** Explicit integrator decision; proposedWorldPlacement is never applied automatically. */
  position?: readonly [number, number, number]
  /** False closes this segment even if its metadata has already been fetched. */
  resident?: boolean
}

/** Translation-only placement preserves physical +X chronology and authored collider alignment. */
export function createWalkWorld(metadata: NavigationMetadata, options: WorldPlacement = {}): WalkWorld {
  // Revalidate even typed callers: JSON passed through a cast must not bypass the safety boundary.
  const nav = parseNavigationMetadata(metadata)
  const position = options.position ?? [0, 0, 0]
  if (!vector(position) || (options.resident !== undefined && typeof options.resident !== 'boolean')) throw new NavigationValidationError(['invalid world placement/residency'])
  const [x, y, z] = position
  const surfaces = Object.entries(nav.walkable).map(([id, rect]) => ({ id, minX: rect.x[0] + x, maxX: rect.x[1] + x, minZ: rect.z[0] + z, maxZ: rect.z[1] + z }))
  // Grid-based union construction is quadratic in distinct coordinates; enforce an authored-nav budget.
  const xs = new Set(surfaces.flatMap((rect) => [rect.minX, rect.maxX])), zs = new Set(surfaces.flatMap((rect) => [rect.minZ, rect.maxZ]))
  if (xs.size * zs.size > 65536) throw new NavigationValidationError(['walkable rectangle coordinate grid exceeds the navigation budget'])
  const obstacles: BoxObstacle[] = nav.colliders.map((collider) => ({
    kind: 'box', id: collider.name,
    minX: collider.center[0] + x - collider.size[0] / 2, maxX: collider.center[0] + x + collider.size[0] / 2,
    minZ: collider.center[2] + z - collider.size[2] / 2, maxZ: collider.center[2] + z + collider.size[2] / 2,
    bottom: collider.center[1] + y - collider.size[1] / 2, top: collider.center[1] + y + collider.size[1] / 2,
  }))
  const anchors: Record<string, Point3> = Object.fromEntries(Object.entries(nav.anchors).map(([id, p]) => [id, { x: p[0] + x, y: p[1] + y, z: p[2] + z }]))
  const boundaries = buildFloorBoundaries(surfaces)
  const boundaryWalls: BoxObstacle[] = boundaries.map(({ a, b, outward }, i) => ({
    kind: 'box', id: `resident-boundary-${i}`,
    minX: Math.min(a.x, b.x) + Math.min(0, outward.x * 0.1), maxX: Math.max(a.x, b.x) + Math.max(0, outward.x * 0.1),
    minZ: Math.min(a.z, b.z) + Math.min(0, outward.z * 0.1), maxZ: Math.max(a.z, b.z) + Math.max(0, outward.z * 0.1), bottom: y, top: y + 3.2,
  }))
  const world: WalkWorld = {
    id: nav.id, resident: true, floorY: y,
    chronology: { axis: '+x', firstYear: FIRST_YEAR, lastYear: LAST_YEAR, yearNow: nav.chronology.yearNow, metersPerYear: nav.chronology.metersPerYear, originX: x, hysteresis: YEAR_HYSTERESIS },
    domains: nav.domains.map((domain) => ({ id: domain.id, title: domain.proposedName, themes: domain.proposedThemes, centerZ: (domain.z[0] + domain.z[1]) / 2 + z, halfWidth: (domain.z[1] - domain.z[0]) / 2 })),
    surfaces, boundaries, obstacles, cameraObstacles: [...obstacles, ...boundaryWalls], anchors, spawn: anchors.SPAWN_AVATAR,
  }
  if (!canStand(world, world.spawn)) throw new NavigationValidationError(['SPAWN_AVATAR is outside a safe floor or intersects a collider'])
  if (options.resident === false) return { ...world, resident: false, surfaces: [], boundaries: [], obstacles: [], cameraObstacles: [] }
  return world
}
