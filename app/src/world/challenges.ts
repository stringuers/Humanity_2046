/**
 * Challenge entrances (Museum breach ch1, Doc Agent ch2) and the door of the past.
 *
 * Rules from the nuit baa reference (documentation §8–§9) and the director:
 * - ch1 Museum breach provides the ONLY completion event that can unlock the door of the past.
 * - ch2 Doc Agent has no reward. Euro Tunnel is not part of the museum.
 * - Placeholder panels never count as completion; the prototype's demo button and its sample code
 *   ("CONFIG.CODE") are NOT shipped. No door code exists in this bundle.
 * - A real challenge experience registers a module here (mount + verifier). A verified ch1 result
 *   issues the door code to the visitor; the code is kept in this module's closure only (not in any
 *   store, never passed to the guide) and compared when the visitor types it at the door.
 * - State is per session (the reference marks persistence as an open question; nothing is persisted).
 */
import type { ComponentType } from 'react'
import { create } from 'zustand'
import { emitWorldEvent } from './worldStore'

export type ChallengeId = 'ch1' | 'ch2'
export interface ChallengeDefinition {
  id: ChallengeId
  nom: string
  /** Entrance anchor in segment nav metadata. */
  anchor: string
  recompense: 'code-porte-du-passe' | null
  emplacement: string
}
export const CHALLENGES: readonly ChallengeDefinition[] = Object.freeze([
  { id: 'ch1', nom: 'Museum breach', anchor: 'CHALLENGE_ENTRANCE_ch1', recompense: 'code-porte-du-passe',
    emplacement: 'au-dessus du domaine Planète, côté passé (lien ambré depuis l’esplanade des défis)' },
  { id: 'ch2', nom: 'Doc Agent', anchor: 'CHALLENGE_ENTRANCE_ch2', recompense: null,
    emplacement: 'en haut du chemin 2026, au-delà du domaine Planète' },
])
export const challengeById = (id: string) => CHALLENGES.find((c) => c.id === id) ?? null

/** What a challenge experience reports when the visitor finishes it (opaque proof for its verifier). */
export interface ChallengeResult { challengeId: ChallengeId; proof: unknown }
export type ChallengeVerification = { ok: true; doorCode?: string } | { ok: false; reason: string }
export interface ChallengeExperienceProps {
  /** Return to the museum at the place the visitor left. */
  onExit: () => void
  /** Report completion; the module's own verifier decides. */
  onComplete: (result: ChallengeResult) => Promise<ChallengeVerification>
}
export interface ChallengeModule {
  id: ChallengeId
  Experience: ComponentType<ChallengeExperienceProps>
  /** Official validator supplied with the challenge (client- or server-side). */
  verify: (result: ChallengeResult) => Promise<ChallengeVerification>
}

const modules = new Map<ChallengeId, ChallengeModule>()
let issuedDoorCode: string | null = null
let failedAttempts = 0, lockedUntil = 0

interface ChallengeState {
  available: ChallengeId[]
  completed: ChallengeId[]
  codeObtained: boolean
  doorOpen: boolean
  active: ChallengeId | null
  doorMessage: string | null
}
export const useChallengeStore = create<ChallengeState>(() => ({
  available: [], completed: [], codeObtained: false, doorOpen: false, active: null, doorMessage: null,
}))

export function registerChallengeModule(module: ChallengeModule) {
  modules.set(module.id, module)
  useChallengeStore.setState((s) => ({ available: [...new Set([...s.available, module.id])] }))
}
export const challengeModule = (id: ChallengeId) => modules.get(id) ?? null

export function enterChallenge(id: ChallengeId): boolean {
  if (!modules.has(id)) return false
  useChallengeStore.setState({ active: id })
  return true
}
export function exitChallenge() { useChallengeStore.setState({ active: null }) }

export async function reportChallengeResult(result: ChallengeResult): Promise<ChallengeVerification> {
  const module = modules.get(result.challengeId)
  if (!module) return { ok: false, reason: 'Aucune expérience officielle n’est installée pour ce défi.' }
  let verdict: ChallengeVerification
  try { verdict = await module.verify(result) } catch { verdict = { ok: false, reason: 'La vérification du défi a échoué.' } }
  if (!verdict.ok) return verdict
  const challenge = challengeById(result.challengeId)
  if (challenge?.recompense === 'code-porte-du-passe') {
    if (typeof verdict.doorCode !== 'string' || !/^[\w-]{4,64}$/.test(verdict.doorCode.trim())) {
      return { ok: false, reason: 'Le défi n’a pas délivré de code valide.' }
    }
    issuedDoorCode = verdict.doorCode.trim()
    useChallengeStore.setState({ codeObtained: true })
  }
  useChallengeStore.setState((s) => ({ completed: [...new Set([...s.completed, result.challengeId])] }))
  emitWorldEvent({ type: 'challenge-completed', challengeId: result.challengeId })
  return verdict
}

const norm = (s: string) => s.trim().toUpperCase()
/** Door of the past: compares the typed code with the one ch1 issued this session (reference §9). */
export function tryUnlockDoor(input: string): boolean {
  const state = useChallengeStore.getState()
  if (state.doorOpen) return true
  const now = Date.now()
  if (now < lockedUntil) {
    useChallengeStore.setState({ doorMessage: 'Trop d’essais. Patientez quelques secondes.' })
    return false
  }
  if (issuedDoorCode && input && norm(input) === norm(issuedDoorCode)) {
    failedAttempts = 0
    useChallengeStore.setState({ doorOpen: true, doorMessage: null })
    emitWorldEvent({ type: 'door-opened' })
    return true
  }
  failedAttempts += 1
  if (failedAttempts >= 5) { lockedUntil = now + 5000; failedAttempts = 0 }
  useChallengeStore.setState({ doorMessage: 'Code incorrect. Réessayez.' })
  return false
}
export function clearDoorMessage() { useChallengeStore.setState({ doorMessage: null }) }

/** Lets the guide filter an external model's answer without ever reading the code itself. */
export function containsIssuedCode(text: string): boolean {
  return !!issuedDoorCode && norm(text).includes(norm(issuedDoorCode))
}
export function redactIssuedCode(text: string): string {
  if (!issuedDoorCode) return text
  const escaped = issuedDoorCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(escaped, 'gi'), '[code masqué]')
}

/** Development/QA only: a stand-in ch1 whose code is random per session (never a fixed value). */
export function registerDevelopmentTestChallenge(): string | null {
  if (!import.meta.env.DEV) return null
  const code = `TEST-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  registerChallengeModule({
    id: 'ch1',
    Experience: () => null,
    verify: async () => ({ ok: true, doorCode: code }),
  })
  return code
}
