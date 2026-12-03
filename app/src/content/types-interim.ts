/**
 * INTERIM content types for KIM-001, written to the exact field contract of
 * Contract v4 ("Content interface"). CODEX will land the canonical version in
 * src/types/content.ts via CX-009; when it does, exhibits.ts/narrative.ts
 * should switch their import to '@/types/content' and this file should be
 * removed. Field names, optionality and literal unions intentionally mirror
 * the contract so the swap is mechanical.
 */

export type EvidenceStatus =
  | 'VERIFIED HISTORY'
  | 'CURRENT RESEARCH'
  | 'PLAUSIBLE SCENARIO'
  | 'SPECULATIVE FUTURE'
  | 'UNRESOLVED'

export type GalleryId =
  | 'health'
  | 'ai'
  | 'water-food'
  | 'climate'
  | 'energy-materials'
  | 'space'
  | 'cities'
  | 'education'
  | 'cooperation'
  | 'culture'

export type SourceType = 'primary' | 'peer-reviewed' | 'institutional' | 'context'

export interface ExhibitSource {
  title: string
  publisher: string
  /** HTTPS URL that directly supports the associated claim. */
  url: string
  /** Actual ISO date (YYYY-MM-DD) or null when genuinely unknown — never invented. */
  publishedAt: string | null
  /** Actual ISO date the source was retrieved and read. */
  accessedAt: string
  sourceType: SourceType
}

export interface VisualAsset {
  /** Local public URL, e.g. /models/exhibits/<id>.glb — no path traversal. */
  url: string
  license: string
  attribution: string
  provenance: string
}

export interface Scenario {
  currentBasis: string
  assumptions: string[]
  barriers: string[]
  risks: string[]
  /** Qualitative only — fabricated probabilities are forbidden. */
  confidenceExplanation: string
}

export interface ExhibitContent {
  id: string
  title: string
  subtitle?: string
  year: number
  galleryId: GalleryId
  humanChallenge: string
  breakthrough: string
  howItWorks: string
  humanImpact: string
  contributors: string[]
  limitations: string[]
  risksAndEthics: string[]
  evidenceStatus: EvidenceStatus
  sources: ExhibitSource[]
  uncertaintyNote: string
  relatedExhibitIds: string[]
  interactionConcept: string
  visualAsset: VisualAsset | null
  /** Required for PLAUSIBLE SCENARIO / SPECULATIVE FUTURE; null for history. */
  scenario: Scenario | null
}
