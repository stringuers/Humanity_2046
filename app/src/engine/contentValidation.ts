import type { ExhibitContent } from '@/types/content'

const statuses = new Set(['VERIFIED HISTORY', 'CURRENT RESEARCH', 'PLAUSIBLE SCENARIO', 'SPECULATIVE FUTURE', 'UNRESOLVED'])
const galleries = new Set(['health', 'ai', 'water-food', 'climate', 'energy-materials', 'space', 'cities', 'education', 'cooperation', 'culture'])
const sourceTypes = new Set(['primary', 'peer-reviewed', 'institutional', 'context'])
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const texts = (value: unknown, nonempty = true): value is string[] => Array.isArray(value) && (!nonempty || value.length > 0) && value.every(text)

function date(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function https(value: unknown): boolean {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password
  } catch { return false }
}

/** Structural validation cannot establish scientific truth or asset rights. */
export function validateContentCatalog(value: unknown, existingIds: readonly string[] = []): { valid: boolean; issues: string[] } {
  const issues: string[] = []
  if (!Array.isArray(value)) return { valid: false, issues: ['catalog must be an array'] }
  const ids = new Set(existingIds)
  const newIds = new Set<string>()
  value.forEach((item, index) => {
    if (!record(item)) return
    if (typeof item.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) {
      if (ids.has(item.id)) issues.push(`[${index}].id must be unique`)
      ids.add(item.id)
      newIds.add(item.id)
    }
  })
  value.forEach((item, index) => {
    const at = `[${index}]`
    if (!record(item)) { issues.push(`${at} must be an object`); return }
    if (!text(item.id) || !newIds.has(item.id)) issues.push(`${at}.id must be a slug`)
    for (const field of ['title', 'humanChallenge', 'breakthrough', 'howItWorks', 'humanImpact', 'uncertaintyNote', 'interactionConcept']) {
      if (!text(item[field])) issues.push(`${at}.${field} must be nonempty text`)
    }
    if (!Number.isInteger(item.year) || Number(item.year) < 2006 || Number(item.year) > 2046) issues.push(`${at}.year must be within 2006–2046`)
    if (!galleries.has(String(item.galleryId))) issues.push(`${at}.galleryId is unknown`)
    if (!statuses.has(String(item.evidenceStatus))) issues.push(`${at}.evidenceStatus is unknown`)
    for (const field of ['contributors', 'limitations', 'risksAndEthics']) {
      if (!texts(item[field])) issues.push(`${at}.${field} must contain text`)
    }
    if (!texts(item.relatedExhibitIds, false)) issues.push(`${at}.relatedExhibitIds must be an array of IDs`)
    else if (item.relatedExhibitIds.some((id) => !ids.has(id) || id === item.id) || new Set(item.relatedExhibitIds).size !== item.relatedExhibitIds.length) issues.push(`${at}.relatedExhibitIds contains an invalid reference`)
    if (!Array.isArray(item.sources)) issues.push(`${at}.sources must be an array`)
    else item.sources.forEach((source, sourceIndex) => {
      const path = `${at}.sources[${sourceIndex}]`
      if (!record(source)) { issues.push(`${path} must be an object`); return }
      if (!text(source.title) || !text(source.publisher) || !https(source.url)) issues.push(`${path} requires a title, publisher and credential-free HTTPS URL`)
      if (!sourceTypes.has(String(source.sourceType))) issues.push(`${path}.sourceType is unknown`)
      if (!date(source.accessedAt) || (source.publishedAt !== null && !date(source.publishedAt))) issues.push(`${path} dates must be real ISO dates or a null publication date`)
    })
    if (item.evidenceStatus === 'VERIFIED HISTORY' && (Number(item.year) > 2026 || !Array.isArray(item.sources) || item.sources.length === 0)) issues.push(`${at} historical claims require a historical year and sources`)
    const future = item.evidenceStatus === 'PLAUSIBLE SCENARIO' || item.evidenceStatus === 'SPECULATIVE FUTURE'
    if (future) {
      if (!record(item.scenario)) issues.push(`${at}.scenario is required`)
      else {
        if (!text(item.scenario.currentBasis) || !text(item.scenario.confidenceExplanation)) issues.push(`${at}.scenario requires basis and qualitative uncertainty`)
        for (const field of ['assumptions', 'barriers', 'risks']) if (!texts(item.scenario[field])) issues.push(`${at}.scenario.${field} must contain text`)
      }
      if (item.evidenceStatus === 'PLAUSIBLE SCENARIO' && (!Array.isArray(item.sources) || item.sources.length === 0)) issues.push(`${at} plausible scenarios require sources for their current basis`)
    } else if (item.scenario !== null) issues.push(`${at}.scenario must be null for non-scenarios`)
    if (item.visualAsset !== null) {
      const asset = item.visualAsset
      if (!record(asset) || typeof asset.url !== 'string' || !/^\/models\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.glb$/.test(asset.url) || !text(asset.license) || !text(asset.attribution) || !text(asset.provenance)) issues.push(`${at}.visualAsset requires a safe local GLB path and provenance`)
    }
  })
  return { valid: issues.length === 0, issues }
}

export function requireContentCatalog(value: unknown, existingIds: readonly string[] = []): ExhibitContent[] {
  const result = validateContentCatalog(value, existingIds)
  if (!result.valid) throw new Error(`Invalid exhibit catalog: ${result.issues.join('; ')}`)
  return value as ExhibitContent[]
}
