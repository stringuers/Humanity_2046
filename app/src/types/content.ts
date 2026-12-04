import type { EvidenceStatus } from './museum'

export type GalleryId = 'health' | 'ai' | 'water-food' | 'climate' | 'energy-materials' | 'space' | 'cities' | 'education' | 'cooperation' | 'culture'
export type SourceType = 'primary' | 'peer-reviewed' | 'institutional' | 'context'

export interface ExhibitSource {
  title: string
  publisher: string
  url: string
  publishedAt: string | null
  accessedAt: string
  sourceType: SourceType
}

export interface VisualAsset {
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
  scenario: Scenario | null
}
