import { useCallback, useEffect, useState } from 'react'

export type VisitorEmblemId = 'none' | 'astrolabe' | 'olive' | 'compass' | 'prism'

export interface VisitorProfile {
  name: string
  emblem: VisitorEmblemId
  savedArtifacts: string[]
}

const STORAGE_KEY = 'humanity-2046-visitor-v1'
const CHANGE_EVENT = 'humanity-2046-visitor-change'

const DEFAULT_PROFILE: VisitorProfile = {
  name: '',
  emblem: 'none',
  savedArtifacts: [],
}

const VALID_EMBLEMS: VisitorEmblemId[] = ['none', 'astrolabe', 'olive', 'compass', 'prism']

export const VISITOR_EMBLEMS: { id: VisitorEmblemId; label: string; description: string }[] = [
  { id: 'none', label: 'No emblem', description: 'Unmarked visitor pass' },
  { id: 'astrolabe', label: 'Astrolabe', description: 'Deep time & observation' },
  { id: 'olive', label: 'Olive', description: 'Living continuity & stewardship' },
  { id: 'compass', label: 'Compass', description: 'Wayfinding & inquiry' },
  { id: 'prism', label: 'Prism', description: 'Evidence & clarity' },
]

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trimStart().slice(0, 32)
}

function readProfile(): VisitorProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PROFILE
    const parsed = JSON.parse(raw) as Partial<VisitorProfile> | null
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PROFILE
    const emblem = VALID_EMBLEMS.includes(parsed.emblem as VisitorEmblemId)
      ? (parsed.emblem as VisitorEmblemId)
      : 'none'
    const savedArtifacts = Array.isArray(parsed.savedArtifacts)
      ? [...new Set(parsed.savedArtifacts.filter((id): id is string => typeof id === 'string' && id.length > 0))]
      : []
    return {
      name: sanitizeName(parsed.name).trim(),
      emblem,
      savedArtifacts,
    }
  } catch {
    return DEFAULT_PROFILE
  }
}

function writeProfile(next: VisitorProfile) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT))
  } catch {
    // Local storage may be restricted in private browsing; fail silently.
  }
}

export function useVisitorProfile() {
  const [profile, setProfile] = useState<VisitorProfile>(() => readProfile())

  useEffect(() => {
    const sync = () => setProfile(readProfile())
    window.addEventListener(CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const setName = useCallback((name: string) => {
    const current = readProfile()
    const next: VisitorProfile = { ...current, name: sanitizeName(name) }
    setProfile(next)
    writeProfile({ ...next, name: next.name.trim() })
  }, [])

  const setEmblem = useCallback((emblem: VisitorEmblemId) => {
    if (!VALID_EMBLEMS.includes(emblem)) return
    const current = readProfile()
    const next: VisitorProfile = { ...current, emblem }
    setProfile(next)
    writeProfile(next)
  }, [])

  const toggleSavedArtifact = useCallback((artifactId: string) => {
    const current = readProfile()
    const exists = current.savedArtifacts.includes(artifactId)
    const savedArtifacts = exists
      ? current.savedArtifacts.filter((id) => id !== artifactId)
      : [...current.savedArtifacts, artifactId]
    const next: VisitorProfile = { ...current, savedArtifacts }
    setProfile(next)
    writeProfile(next)
  }, [])

  const clearProfile = useCallback(() => {
    setProfile(DEFAULT_PROFILE)
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY)
        window.dispatchEvent(new CustomEvent(CHANGE_EVENT))
      } catch {
        // Ignore storage errors.
      }
    }
  }, [])

  return {
    profile,
    setName,
    setEmblem,
    toggleSavedArtifact,
    isSaved: (artifactId: string) => profile.savedArtifacts.includes(artifactId),
    clearProfile,
  }
}
