/**
 * HUMANITY 2046 — shared spatial source of truth (WORLD CONTRACT v1).
 *
 * Owner: technical lead (CLAUDE). UI (Antigravity) and content (Kimi) READ this module;
 * they never redefine chronology, domains or placement locally.
 *
 * World frame: metres, Y-up (three.js). The Central Hall sits at the origin.
 * Chronology runs along world +X: 2026 is x = 0 on the Hall's main axis, 3.6 m per year,
 * so 2006 is x = -72 and 2046 is x = +72 (40 intervals, 41 annual markers, 144 m).
 * Depth into the open-space museum is world -Z. The three thematic domains are parallel
 * bands at increasing depth; passages cross between them at fixed years, which keeps every
 * domain on the same chronological x.
 */
import type { NavigationMetadata } from '@/engine/walk/navMetadata'
import type { GalleryId } from '@/types/content'

export const WORLD_CONTRACT_VERSION = '1.0.0'

export const CHRONOLOGY = Object.freeze({
  firstYear: 2006,
  lastYear: 2046,
  /** The present: the 2026 transition installation stands here. */
  originYear: 2026,
  /** World x of the origin year. */
  originX: 0,
  metersPerYear: 3.6,
})

export type Era = 'documented' | 'researched' | 'speculative'

export function isWorldYear(year: number): boolean {
  return Number.isInteger(year) && year >= CHRONOLOGY.firstYear && year <= CHRONOLOGY.lastYear
}
/** Centre of a year bay in world x. */
export function xOfYear(year: number): number {
  return CHRONOLOGY.originX + (year - CHRONOLOGY.originYear) * CHRONOLOGY.metersPerYear
}
/** Inclusive-exclusive world x interval owned by a year bay. */
export function yearBounds(year: number): [number, number] {
  const x = xOfYear(year)
  return [x - CHRONOLOGY.metersPerYear / 2, x + CHRONOLOGY.metersPerYear / 2]
}
/** Matches catalog.timelineZone: documented ≤ 2026, research 2027–2036, speculative ≥ 2037. */
export function eraOfYear(year: number): Era {
  return year <= 2026 ? 'documented' : year <= 2036 ? 'researched' : 'speculative'
}
export const ANNUAL_MARKERS = Object.freeze(
  Array.from({ length: CHRONOLOGY.lastYear - CHRONOLOGY.firstYear + 1 }, (_, i) => {
    const year = CHRONOLOGY.firstYear + i
    return Object.freeze({ year, x: xOfYear(year), era: eraOfYear(year) })
  }),
)

/** Approved by the director (REQUEST-CL-CX-006). Band order = depth from the entrance. */
export type DomainId = 'humanity' | 'technology' | 'planet'
export interface DomainDefinition {
  id: DomainId
  title: string
  /** Asset band identifier in segment nav metadata. */
  band: 'D1' | 'D2' | 'D3'
  themes: readonly GalleryId[]
  accent: string
}
export const DOMAINS: readonly DomainDefinition[] = Object.freeze([
  { id: 'humanity', title: 'Humanity', band: 'D1', themes: ['health', 'education', 'cooperation', 'culture'], accent: '#D9A86C' },
  { id: 'technology', title: 'Technology', band: 'D2', themes: ['ai', 'space', 'cities'], accent: '#8FB3C9' },
  { id: 'planet', title: 'Planet', band: 'D3', themes: ['water-food', 'climate', 'energy-materials'], accent: '#8EAE91' },
])
export const domainById = (id: string | null) => DOMAINS.find((d) => d.id === id) ?? null
export const domainOfTheme = (theme: GalleryId) => DOMAINS.find((d) => d.themes.includes(theme)) ?? null

/**
 * World-layout decision DECISION-LEAD-001: the open-space museum is anchored with its 2026 spine
 * on the Hall's -Z axis and its entrance at z = -31, beyond every radial gallery footprint
 * (gallery-02/03 reach z ≈ -27.3). Translation only: segment-local +X chronology is preserved.
 */
export const OPEN_SPACE_ORIGIN: readonly [number, number, number] = Object.freeze([0, 0, -31])

export type SegmentStatus = 'built' | 'planned'
export interface SegmentDefinition {
  id: string
  years: [number, number]
  status: SegmentStatus
  model?: string
  collision?: string
  nav?: string
}
const MODELS = `${import.meta.env.BASE_URL}models/architecture/`
export const SEGMENTS: readonly SegmentDefinition[] = Object.freeze([
  { id: 'open-space-past', years: [2006, 2021], status: 'planned' },
  {
    id: 'open-space-segment', years: [2022, 2030], status: 'built',
    model: `${MODELS}open-space-segment.glb`, collision: `${MODELS}open-space-segment.collision.glb`, nav: `${MODELS}open-space-segment.nav.json`,
  },
  { id: 'open-space-future', years: [2031, 2046], status: 'planned' },
])
export const segmentOfYear = (year: number) => SEGMENTS.find((s) => year >= s.years[0] && year <= s.years[1]) ?? null
export const isYearBuilt = (year: number) => segmentOfYear(year)?.status === 'built'

export const AVATAR = Object.freeze({
  url: `${import.meta.env.BASE_URL}models/avatar/visitor-avatar.glb`,
  height: 1.746,
  /** Authored stride: the in-place Walk clip covers 1.4 m per 1 s cycle. */
  nominalWalkSpeed: 1.4,
  walkSpeed: 1.4,
  /** Shift: brisk walk; the same clip plays faster so the stride stays planted. */
  briskSpeed: 2.6,
  radius: 0.3,
})

/** Exhibit bindings: content ids bound to physical plinth anchors. Content is never invented here. */
export type ExhibitSource = 'curated' | 'legacy'
export interface ExhibitBinding {
  exhibitId: string
  source: ExhibitSource
  year: number
  domain: DomainId
  /** Plinth-top anchor in segment nav metadata. */
  anchor: string
  /** Separate artifact GLB (curated) … */
  model?: string
  /** … or a node of the legacy collection-artifacts.glb (legacy). */
  legacyNode?: string
  /** Uniform display scale for the plinth (maquettes are authored at physical scale). */
  displayScale?: number
}
export const EXHIBIT_BINDINGS: readonly ExhibitBinding[] = Object.freeze([
  {
    exhibitId: 'fusion-ignition', source: 'curated', year: 2022, domain: 'planet', anchor: 'EXHIBIT_D3_2022',
    model: `${import.meta.env.BASE_URL}models/exhibits/fusion-ignition.glb`, displayScale: 1,
  },
  {
    exhibitId: 'golden-eye', source: 'legacy', year: 2022, domain: 'technology', anchor: 'EXHIBIT_D2_2022',
    legacyNode: 'HOTSPOT_ARTIFACT_2022', displayScale: 0.55,
  },
])

/** Approved band ids → approved domains, without trusting proposed names in exported metadata. */
export function withApprovedDomains(nav: NavigationMetadata): NavigationMetadata {
  return {
    ...nav,
    domains: nav.domains.map((d) => {
      const approved = DOMAINS.find((domain) => domain.band === d.id)
      return approved ? { id: approved.id, proposedName: approved.title, proposedThemes: [...approved.themes], z: d.z } : d
    }),
  }
}

/** Map geometry for UI (world coordinates, metres). Built from validated nav metadata only. */
export interface WorldMap {
  version: string
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number }
  walkable: { id: string; minX: number; maxX: number; minZ: number; maxZ: number }[]
  obstacles: { id: string; minX: number; maxX: number; minZ: number; maxZ: number }[]
  domains: { id: DomainId; title: string; accent: string; minZ: number; maxZ: number }[]
  years: { year: number; x: number; era: Era; built: boolean }[]
  passages: { id: string; year: number; x: number; minZ: number; maxZ: number }[]
  exhibits: { exhibitId: string; source: ExhibitSource; year: number; domain: DomainId; x: number; z: number }[]
  challengeEntrances: { id: string; x: number; z: number }[]
  installation2026: { x: number; z: number } | null
}

export function buildWorldMap(nav: NavigationMetadata, passages: { id: string; year: number; x: number; z: [number, number] }[] = []): WorldMap {
  const [ox, , oz] = OPEN_SPACE_ORIGIN
  const walkable = Object.entries(nav.walkable).map(([id, r]) => ({ id, minX: r.x[0] + ox, maxX: r.x[1] + ox, minZ: r.z[0] + oz, maxZ: r.z[1] + oz }))
  const obstacles = nav.colliders.map((c) => ({
    id: c.name, minX: c.center[0] - c.size[0] / 2 + ox, maxX: c.center[0] + c.size[0] / 2 + ox,
    minZ: c.center[2] - c.size[2] / 2 + oz, maxZ: c.center[2] + c.size[2] / 2 + oz,
  }))
  const all = [...walkable, ...obstacles]
  const anchor = (name: string) => nav.anchors[name] ? { x: nav.anchors[name][0] + ox, z: nav.anchors[name][2] + oz } : null
  return {
    version: WORLD_CONTRACT_VERSION,
    bounds: {
      minX: Math.min(...all.map((r) => r.minX)), maxX: Math.max(...all.map((r) => r.maxX)),
      minZ: Math.min(...all.map((r) => r.minZ)), maxZ: Math.max(...all.map((r) => r.maxZ)),
    },
    walkable, obstacles,
    domains: withApprovedDomains(nav).domains.flatMap((d) => {
      const def = domainById(d.id)
      return def ? [{ id: def.id, title: def.title, accent: def.accent, minZ: d.z[0] + oz, maxZ: d.z[1] + oz }] : []
    }),
    years: ANNUAL_MARKERS.map((m) => ({ year: m.year, x: m.x, era: m.era, built: isYearBuilt(m.year) })),
    passages: passages.map((p) => ({ id: p.id, year: p.year, x: p.x + ox, minZ: p.z[0] + oz, maxZ: p.z[1] + oz })),
    exhibits: EXHIBIT_BINDINGS.flatMap((b) => {
      const p = anchor(b.anchor)
      return p ? [{ exhibitId: b.exhibitId, source: b.source, year: b.year, domain: b.domain, x: p.x, z: p.z }] : []
    }),
    challengeEntrances: Object.keys(nav.anchors).filter((k) => k.startsWith('CHALLENGE_ENTRANCE_')).map((k) => ({ id: k.replace('CHALLENGE_ENTRANCE_', ''), ...anchor(k)! })),
    installation2026: anchor('INSTALLATION_2026'),
  }
}

/** Performance budgets for contributed assets (Kimi artifacts, segment modules). */
export const ASSET_BUDGETS = Object.freeze({
  artifact: { maxTriangles: 25_000, maxBytes: 600_000, maxTextureSize: 1024, format: 'glTF 2.0 binary (.glb), Y-up, metres, origin at base centre' },
  segment: { maxTriangles: 160_000, maxBytes: 6_000_000, maxDrawPrimitives: 24 },
  frame: { targetFps: 60, maxDrawCalls: 120 },
})
