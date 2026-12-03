import { thematicCollections } from '@/data/catalog'
import type { EvidenceStatus } from '@/types/museum'

export const EVIDENCE_META: Record<
  EvidenceStatus,
  {
    label: string
    shortLabel: string
    toneClass: string
    summary: string
    symbol: string
  }
> = {
  'VERIFIED HISTORY': {
    label: 'VERIFIED HISTORY',
    shortLabel: 'Verified history',
    toneClass: 'evidence-badge--verified',
    summary: 'Documented event or achievement supported by primary or institutional sources.',
    symbol: '◆',
  },
  'CURRENT RESEARCH': {
    label: 'CURRENT RESEARCH',
    shortLabel: 'Current research',
    toneClass: 'evidence-badge--research',
    summary: 'Active scientific or engineering work underway; not yet deployed at scale.',
    symbol: '◈',
  },
  'PLAUSIBLE SCENARIO': {
    label: 'PLAUSIBLE SCENARIO',
    shortLabel: 'Plausible scenario',
    toneClass: 'evidence-badge--plausible',
    summary: 'Future possibility grounded in current trends, carrying explicit assumptions and barriers.',
    symbol: '◇',
  },
  'SPECULATIVE FUTURE': {
    label: 'SPECULATIVE FUTURE',
    shortLabel: 'Speculative future',
    toneClass: 'evidence-badge--speculative',
    summary: 'Imaginative future scenario for reflection — not a forecast or confirmed milestone.',
    symbol: '○',
  },
  UNRESOLVED: {
    label: 'UNRESOLVED',
    shortLabel: 'Unresolved',
    toneClass: 'evidence-badge--unresolved',
    summary: 'Evidence is incomplete, contested, or awaiting independent source verification.',
    symbol: '◌',
  },
}

export function getExhibitThemeTitle(artifactId: string): string | null {
  const match = thematicCollections.find((collection) => collection.artifactIds.includes(artifactId))
  return match?.title ?? null
}
