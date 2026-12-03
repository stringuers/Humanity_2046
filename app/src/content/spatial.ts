import type { GalleryId } from './types-interim'

/**
 * KIM-001 — spatial presentation layer for the first six exhibits.
 *
 * Written for a visitor avatar physically walking the Collection Walk
 * (2006 → 2046), not for a page of cards. Each entry supplies the four
 * text scales a walkable exhibit needs — plinth label, year marker,
 * proximity-triggered introduction, one-sentence human impact — plus the
 * interaction technique (from the approved vocabulary) and a placement
 * proposal CODEX/CLAUDE can use when laying out the walk.
 *
 * Approved interaction vocabulary (master prompt):
 * liquid cursor reveal · particle disintegration · 3D product flip ·
 * cylinder carousel · genie scroll · clip-path reveal · hyperspace transition
 */

export type InteractionTechnique =
  | 'liquid-cursor-reveal'
  | 'particle-disintegration'
  | '3d-product-flip'
  | 'cylinder-carousel'
  | 'genie-scroll'
  | 'clip-path-reveal'
  | 'hyperspace-transition'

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
  /**
   * Existing artifacts (museum catalog) this exhibit should stand near —
   * chronological neighbours on the walk or thematic kin in the gallery.
   */
  neighbors: string[]
  /** Display platform proposal for CLAUDE's scene layout. */
  platform: string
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

const WALK_PLATFORM =
  'Collection Walk plinth, display height ~1.9–2.8 m, origin grounded at plinth centre'

export const spatialExhibits: SpatialExhibit[] = [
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
      neighbors: ['pluto-encounter', 'golden-eye'],
      platform: WALK_PLATFORM,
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
      neighbors: ['genome-editors', 'learning-machine'],
      platform: WALK_PLATFORM,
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
      neighbors: ['golden-eye'],
      platform: WALK_PLATFORM,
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
      neighbors: ['fusion-ignition', 'ocean-commons'],
      platform: WALK_PLATFORM,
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
      neighbors: ['messenger-cure', 'ocean-commons'],
      platform: WALK_PLATFORM,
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
      neighbors: ['ocean-commons', 'fusion-first-light'],
      platform: WALK_PLATFORM,
    },
  },
]
