import type { GalleryId } from '../types/content'

/**
 * KIM-001 — spatial presentation layer, aligned to Claude's physically built
 * open-space segment (open-space-segment.nav.json v1.0.0, integration 2f66da2).
 *
 * Written for a visitor avatar physically walking the chronology
 * (x = (year − 2026) × 3.6 m), not for a page of cards. Each entry supplies
 * the text scales a walkable exhibit needs — plinth label, year marker,
 * proximity-triggered introduction, one-sentence human impact — plus the
 * interaction technique (approved vocabulary) and placement.
 *
 * Domain mapping (director-approved grouping, answering REQUEST-CL-CX-006):
 *   D1 = HUMANITY    → health · education · cooperation · culture
 *   D2 = TECHNOLOGY  → ai · space · cities
 *   D3 = PLANET      → water-food · climate · energy-materials
 * The three physical halls hold one domain each; the ten thematic
 * collections (galleryId) live inside them unchanged.
 *
 * Approved interaction vocabulary (Contract v5, nine effects):
 * liquid cursor reveal · clip-path reveal · genie scroll ·
 * cinematic 3D flythrough · object click momentum · particle
 * disintegration · 3D artifact flip · hyperspace transition ·
 * spatial cylinder carousel
 */

export type InteractionTechnique =
  | 'liquid-cursor-reveal'
  | 'clip-path-reveal'
  | 'genie-scroll'
  | 'cinematic-3d-flythrough'
  | 'object-click-momentum'
  | 'particle-disintegration'
  | '3d-product-flip'
  | 'hyperspace-transition'
  | 'cylinder-carousel'

export type WalkDomain = 'HUMANITY' | 'TECHNOLOGY' | 'PLANET'

/** Physical hall id in the open-space segment. */
export type SegmentHall = 'D1' | 'D2' | 'D3'

export const domainOfHall: Record<SegmentHall, WalkDomain> = {
  D1: 'HUMANITY',
  D2: 'TECHNOLOGY',
  D3: 'PLANET',
}

export type WalkZone =
  /** 2006–2026 — VERIFIED HISTORY / documented. */
  | 'documented'
  /** 2027–2036 — grounded in current research. */
  | 'researched'
  /** 2037–2046 — clearly imagined futures. */
  | 'speculative'

export interface PlacementProposal {
  /** Position on the chronological walk. */
  year: number
  zone: WalkZone
  galleryId: GalleryId
  domain: WalkDomain
  /**
   * Real anchor in open-space-segment.nav.json (e.g. 'EXHIBIT_D2_2022'),
   * or null when the exhibit's year has no built bay yet (outside the
   * resident 2022–2030 segment).
   */
  placementAnchor: string | null
  /**
   * Module-local runtime coordinates [x, y, z] of the plinth top from
   * open-space-segment.nav.json; null until the segment exists.
   */
  worldPosition: [number, number, number] | null
  /**
   * Existing artifacts (museum catalog) this exhibit should stand near —
   * chronological neighbours on the walk or thematic kin in the galleries.
   */
  neighbors: string[]
}

export interface SpatialExhibit {
  /** Matches ExhibitContent.id in ./exhibits.ts. */
  exhibitId: string
  /** Short architectural label for the plinth — at most 8 words. */
  shortLabel: string
  /** Text of the physical year marker at the exhibit's position on the walk. */
  yearMarkerText: string
  /** 1–2 sentences, triggered when the avatar steps into the exhibit's radius. */
  proximityIntro: string
  /** The single sentence a visitor should carry away. */
  oneSentenceImpact: string
  interactionTechnique: InteractionTechnique
  /** One line on what the interaction is meant to make the visitor feel/learn. */
  interactionPurpose: string
  placement: PlacementProposal
}

export const spatialExhibits: SpatialExhibit[] = [
  // ---- Resident segment 2022–2030 (physically built bays) ----
  {
    exhibitId: 'golden-eye',
    shortLabel: 'The Golden Eye Opens',
    yearMarkerText: '2022 — Webb’s first images reach Earth',
    proximityIntro:
      'Eighteen hexagons of gold, hidden behind a sunshield the size of a tennis court, a million miles from home. When this eye opened in July 2022, the universe’s first galaxies were suddenly visible.',
    oneSentenceImpact:
      'Webb turned twenty-five years and ten billion dollars of patience into the deepest look back in time humanity has ever taken — and gave every image away.',
    interactionTechnique: 'clip-path-reveal',
    interactionPurpose:
      'Peel back fairing, sunshield and mirror wings until the golden hexagons open — understanding why a telescope too big for any rocket had to learn to fold.',
    placement: {
      year: 2022,
      zone: 'documented',
      galleryId: 'space',
      domain: 'TECHNOLOGY',
      placementAnchor: 'EXHIBIT_D2_2022',
      worldPosition: [-14.4, 0.95, -26.56],
      neighbors: ['fusion-ignition'],
    },
  },
  {
    exhibitId: 'twice-a-year',
    shortLabel: 'Twice a Year',
    yearMarkerText: '2025 — One injection, six months of protection',
    proximityIntro:
      'Two injections a year instead of a pill every single day. In the trial that mattered most, not one of 2,134 young women was infected — and the question became not whether it works, but who can reach it.',
    oneSentenceImpact:
      'Lenacapavir made HIV prevention a twice-yearly ritual — the closest humanity has come to switching off a pandemic, if access keeps pace with chemistry.',
    interactionTechnique: 'object-click-momentum',
    interactionPurpose:
      'Spin a year-wheel of 365 daily doses streaming past, then stop it at two gold markers — feeling in the wrist what the calendar costs and what it gave back.',
    placement: {
      year: 2025,
      zone: 'documented',
      galleryId: 'health',
      domain: 'HUMANITY',
      placementAnchor: 'EXHIBIT_D1_2025',
      worldPosition: [-3.6, 0.95, -12.56],
      neighbors: [],
    },
  },
  {
    exhibitId: 'fusion-ignition',
    shortLabel: 'Starfire, Contained',
    yearMarkerText: '2022 — First fusion ignition in a laboratory',
    proximityIntro:
      'For less than a billionth of a second, 192 lasers crushed a pellet of frozen hydrogen into a fraction of starfire — and it gave back more energy than the lasers delivered. The honest footnote is part of the exhibit.',
    oneSentenceImpact:
      'Fusion ignition crossed physics’ hardest threshold — more energy out of the fuel than laser energy onto the target — after sixty years of trying.',
    interactionTechnique: 'liquid-cursor-reveal',
    interactionPurpose:
      'Sweep across two hidden ledgers — energy on target versus energy from the wall — and discover why “net energy” needs its footnote.',
    placement: {
      year: 2022,
      zone: 'documented',
      galleryId: 'energy-materials',
      domain: 'PLANET',
      placementAnchor: 'EXHIBIT_D3_2022',
      worldPosition: [-14.4, 0.95, -40.56],
      neighbors: ['golden-eye'],
    },
  },
  {
    exhibitId: 'boots-back',
    shortLabel: 'Boots Back on the Moon',
    yearMarkerText: '2028 — A plausible return to the lunar surface',
    proximityIntro:
      'A landing that has not happened yet — and might. The rockets have flown and the flyby crew has come home, but the lander and the suits have not: this bay holds a plan, displayed with its history of slipping.',
    oneSentenceImpact:
      'If the restructured Artemis plan holds, 2028 ends the longest gap in human exploration — a scenario argued from flown hardware, not a promise.',
    interactionTechnique: 'cinematic-3d-flythrough',
    interactionPurpose:
      'Ride the final kilometres of a south-pole descent and choose the touchdown moment — learning why those shadows are worth the risk.',
    placement: {
      year: 2028,
      zone: 'researched',
      galleryId: 'space',
      domain: 'TECHNOLOGY',
      placementAnchor: 'EXHIBIT_D2_2028',
      worldPosition: [7.2, 0.95, -26.56],
      neighbors: [],
    },
  },
  // ---- Future segments (bays not yet built; anchors pending) ----
  {
    exhibitId: 'black-hole-shadow',
    shortLabel: 'The Shadow of a Black Hole',
    yearMarkerText: '2019 — Earth becomes a single telescope',
    proximityIntro:
      'A ring of fire around a darkness 55 million light-years away. No single telescope on Earth could see it — so eight of them became one planet-sized eye.',
    oneSentenceImpact:
      'Humanity’s first image of a black hole’s shadow proved that planet-scale cooperation can build instruments no single nation could.',
    interactionTechnique: 'cylinder-carousel',
    interactionPurpose:
      'Place telescopes on a turning globe and watch the blur sharpen into a ring — feel why the array had to be as wide as the Earth.',
    placement: {
      year: 2019,
      zone: 'documented',
      galleryId: 'space',
      domain: 'TECHNOLOGY',
      placementAnchor: null,
      worldPosition: null,
      neighbors: ['pluto-encounter', 'golden-eye'],
    },
  },
  {
    exhibitId: 'messenger-cure',
    shortLabel: 'The Messenger Cure',
    yearMarkerText: '2020 — The first mRNA vaccines reach the world',
    proximityIntro:
      'Less than a year after a new virus was identified, a vaccine built from a recipe card of genetic code was being rolled out worldwide. The speed was forty years in the making.',
    oneSentenceImpact:
      'The mRNA platform turned vaccine design into an information problem — and the Nobel Committee credits it with saving millions of lives.',
    interactionTechnique: 'genie-scroll',
    interactionPurpose:
      'Travel from the vial into the lipid nanoparticle, opening it layer by layer until the single swapped molecular letter becomes visible.',
    placement: {
      year: 2020,
      zone: 'documented',
      galleryId: 'health',
      domain: 'HUMANITY',
      placementAnchor: null,
      worldPosition: null,
      neighbors: ['genome-editors', 'learning-machine'],
    },
  },
  {
    exhibitId: 'fusion-first-light',
    shortLabel: 'Fire Brought Home',
    yearMarkerText: '2032 — A plausible first fusion plant on the grid',
    proximityIntro:
      'This exhibit is a wager, not a memory. Private fusion companies hold contracts to deliver grid power in the early 2030s — and fusion has a fifty-year history of arriving late.',
    oneSentenceImpact:
      'If today’s machines deliver even half their promises, the early 2030s are when starfire stops being an experiment and starts being infrastructure.',
    interactionTechnique: '3d-product-flip',
    interactionPurpose:
      'Drag between the timelines fusion makers announced and the dates they delivered, then place your own bet for first grid power.',
    placement: {
      year: 2032,
      zone: 'researched',
      galleryId: 'energy-materials',
      domain: 'PLANET',
      placementAnchor: null,
      worldPosition: null,
      neighbors: ['fusion-ignition', 'ocean-commons'],
    },
  },
  {
    exhibitId: 'tailored-immunity',
    shortLabel: 'Vaccines Made to Measure',
    yearMarkerText: '2033 — A plausible cancer vaccine, composed for one patient',
    proximityIntro:
      'A vaccine designed for exactly one person’s tumour. The first proof that this can work arrived in a clinical trial, not a headline — which is exactly how medicine is supposed to work.',
    oneSentenceImpact:
      'Personalized mRNA cancer vaccines have shown their first positive trial results; a routine treatment in the early 2030s is plausible, not promised.',
    interactionTechnique: 'particle-disintegration',
    interactionPurpose:
      'Watch a tumour’s mutation cloud scatter, choose which markers to encode, and reassemble the chosen sequence into one golden strand.',
    placement: {
      year: 2033,
      zone: 'researched',
      galleryId: 'health',
      domain: 'HUMANITY',
      placementAnchor: null,
      worldPosition: null,
      neighbors: ['messenger-cure', 'ocean-commons'],
    },
  },
  {
    exhibitId: 'lunar-doorstep',
    shortLabel: 'The Lunar Doorstep',
    yearMarkerText: '2038 — A speculative village at the Moon’s south pole',
    proximityIntro:
      'No one has signed for this future. But every obstacle a lunar settlement must overcome is already listed, priced and partially engineered — starting with a night fourteen days long.',
    oneSentenceImpact:
      'A sustained human presence on the Moon in the late 2030s is an argument about engineering and will — presented with the humility it requires.',
    interactionTechnique: 'hyperspace-transition',
    interactionPurpose:
      'Take charge of the settlement’s energy budget through a fourteen-day lunar night and feel why real mission plans revolve around power.',
    placement: {
      year: 2038,
      zone: 'speculative',
      galleryId: 'space',
      domain: 'TECHNOLOGY',
      placementAnchor: null,
      worldPosition: null,
      neighbors: ['ocean-commons', 'fusion-first-light'],
    },
  },
]
