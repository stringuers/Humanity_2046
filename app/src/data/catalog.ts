import { artifacts } from './artifacts'
import type { AnnualMarker, ChallengeSlot, ThematicCollection, TimelineZone } from '@/types/museum'

export function isMuseumYear(year: number): boolean {
  return Number.isInteger(year) && year >= 2006 && year <= 2046
}

export function timelineZone(year: number): TimelineZone {
  if (!isMuseumYear(year)) throw new RangeError('Museum years must be integers from 2006 through 2046.')
  return year <= 2026 ? 'documented-period' : year <= 2036 ? 'research-and-scenarios' : 'speculative-horizon'
}

// A navigable year is not an assertion that an achievement has been documented.
export const annualMarkers: AnnualMarker[] = Array.from({ length: 41 }, (_, index) => {
  const year = 2006 + index
  return { year, zone: timelineZone(year), artifactIds: artifacts.filter((item) => item.year === year).map((item) => item.id) }
})

export const thematicCollections: ThematicCollection[] = [
  { id: 'health', title: 'Health & Medicine', artifactIds: ['genome-editors'], status: 'represented' },
  { id: 'ai', title: 'Artificial Intelligence & Human Capability', artifactIds: ['learning-machine'], status: 'represented' },
  { id: 'water-food', title: 'Water & Food Security', artifactIds: [], status: 'represented' },
  { id: 'climate', title: 'Climate & Biodiversity', artifactIds: ['ocean-commons'], status: 'represented' },
  { id: 'energy-materials', title: 'Clean Energy & Advanced Materials', artifactIds: [], status: 'represented' },
  { id: 'space', title: 'Space Exploration', artifactIds: ['pluto-encounter', 'golden-eye'], status: 'represented' },
  { id: 'cities', title: 'Cities & Mobility', artifactIds: [], status: 'represented' },
  { id: 'education', title: 'Education & Accessibility', artifactIds: [], status: 'represented' },
  { id: 'cooperation', title: 'Human Cooperation', artifactIds: [], status: 'represented' },
  { id: 'culture', title: 'Arts, Culture & Communication', artifactIds: ['personal-interface'], status: 'represented' },
]

export const challengeSlots: ChallengeSlot[] = Array.from({ length: 5 }, (_, index) => ({
  id: `challenge-0${index + 1}`,
  roomId: `gallery-0${index + 1}` as ChallengeSlot['roomId'],
  status: 'awaiting-official-brief',
  officialStatement: null,
}))
