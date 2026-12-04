/**
 * KIM-001 content validator — local, dependency-free.
 *
 * Mirrors the checks CODEX's engine/contentValidation.ts (CX-009) is expected
 * to run, against the Contract v4 field contract. Compile & run:
 *   npx tsc docs/content-research/validate-content.ts --module esnext \
 *     --target es2022 --moduleResolution bundler --skipLibCheck \
 *     --outDir docs/content-research/.validation-out
 *   node docs/content-research/.validation-out/validate-content.js
 */
declare const process: { exit(code: number): never }

import { exhibitContent, firstSliceExhibitId } from '../../app/src/content/exhibits'
import { spatialExhibits, domainOfHall } from '../../app/src/content/spatial'
import type { SegmentHall } from '../../app/src/content/spatial'
import { discoveryAcknowledgements, segmentMoments } from '../../app/src/content/narrative'

// Real anchors from open-space-segment.nav.json v1.0.0 (integration 2f66da2).
const HALL_Z: Record<SegmentHall, number> = { D1: -12.56, D2: -26.56, D3: -40.56 }
const HALL_YEARS: Record<SegmentHall, number[]> = {
  D1: [2022, 2024, 2025, 2027, 2028, 2029, 2030],
  D2: [2022, 2023, 2024, 2025, 2027, 2028, 2030],
  D3: [2022, 2023, 2024, 2025, 2027, 2028, 2029, 2030],
}
const VALID_ANCHORS = new Set(
  (Object.keys(HALL_YEARS) as SegmentHall[]).flatMap((h) =>
    HALL_YEARS[h].map((y) => `EXHIBIT_${h}_${y}`),
  ),
)
const MOMENT_ANCHORS = new Set([
  'NAV_OPEN_SPACE_ENTRY',
  'DOMAIN_D1_PATH',
  'DOMAIN_D2_PATH',
  'DOMAIN_D3_PATH',
  'INSTALLATION_2026',
  'CHALLENGE_ENTRANCE_ch2',
])

const KNOWN_LEGACY_IDS = new Set([
  'personal-interface',
  'genome-editors',
  'pluto-encounter',
  'learning-machine',
  'golden-eye',
  'ocean-commons',
])

const INTERACTION_VOCABULARY = new Set([
  'liquid-cursor-reveal',
  'clip-path-reveal',
  'genie-scroll',
  'cinematic-3d-flythrough',
  'object-click-momentum',
  'particle-disintegration',
  '3d-product-flip',
  'hyperspace-transition',
  'cylinder-carousel',
])

const CURRENT_YEAR = 2026
const errors: string[] = []
const fail = (msg: string) => errors.push(msg)

const ids = new Set<string>()
for (const e of exhibitContent) {
  if (ids.has(e.id)) fail(`duplicate id: ${e.id}`)
  ids.add(e.id)
}
if (!ids.has(firstSliceExhibitId)) fail(`firstSliceExhibitId '${firstSliceExhibitId}' not in collection`)

for (const e of exhibitContent) {
  const at = `[${e.id}]`
  for (const field of ['title', 'humanChallenge', 'breakthrough', 'howItWorks', 'humanImpact', 'uncertaintyNote', 'interactionConcept'] as const) {
    if (!e[field] || !e[field].trim()) fail(`${at} empty required field: ${field}`)
  }
  if (e.year < 2006 || e.year > 2046) fail(`${at} year ${e.year} outside 2006–2046`)
  if (e.contributors.length === 0) fail(`${at} no contributors`)
  if (e.limitations.length === 0) fail(`${at} no limitations — honest limits are mandatory`)
  if (e.risksAndEthics.length === 0) fail(`${at} no risksAndEthics`)

  for (const s of e.sources) {
    if (!s.url.startsWith('https://')) fail(`${at} non-HTTPS source url: ${s.url}`)
    if (!s.accessedAt) fail(`${at} source missing accessedAt: ${s.title}`)
    if (s.publishedAt !== null && !/^\d{4}-\d{2}-\d{2}$/.test(s.publishedAt))
      fail(`${at} publishedAt not ISO YYYY-MM-DD: ${s.title}`)
  }
  for (const rel of e.relatedExhibitIds) {
    if (!ids.has(rel) && !KNOWN_LEGACY_IDS.has(rel)) fail(`${at} unknown relatedExhibitId: ${rel}`)
  }

  const future = e.evidenceStatus === 'PLAUSIBLE SCENARIO' || e.evidenceStatus === 'SPECULATIVE FUTURE'
  if (e.evidenceStatus === 'VERIFIED HISTORY') {
    if (e.year > CURRENT_YEAR) fail(`${at} VERIFIED HISTORY with future year ${e.year}`)
    if (e.sources.length === 0) fail(`${at} VERIFIED HISTORY without sources`)
    if (e.scenario !== null) fail(`${at} VERIFIED HISTORY must not carry a scenario object`)
  }
  if (future) {
    if (e.year <= CURRENT_YEAR) fail(`${at} ${e.evidenceStatus} with past/present year ${e.year}`)
    if (e.sources.length === 0) fail(`${at} ${e.evidenceStatus} needs sources for its basis`)
    if (!e.scenario) {
      fail(`${at} ${e.evidenceStatus} missing scenario object`)
    } else {
      if (!e.scenario.currentBasis.trim()) fail(`${at} scenario.currentBasis empty`)
      for (const arr of ['assumptions', 'barriers', 'risks'] as const) {
        if (e.scenario[arr].length === 0) fail(`${at} scenario.${arr} empty`)
      }
      if (!e.scenario.confidenceExplanation.trim()) fail(`${at} scenario.confidenceExplanation empty`)
      if (/%|probability of|chance of \d/i.test(e.scenario.confidenceExplanation))
        fail(`${at} confidenceExplanation appears to fabricate a numeric probability`)
    }
  }

  if (e.visualAsset) {
    if (e.visualAsset.url.includes('..')) fail(`${at} visualAsset path traversal`)
    if (!e.visualAsset.url.startsWith('/models/exhibits/')) fail(`${at} visualAsset outside /models/exhibits/`)
    if (!e.visualAsset.license.trim() || !e.visualAsset.attribution.trim() || !e.visualAsset.provenance.trim())
      fail(`${at} visualAsset missing license/attribution/provenance`)
  } else {
    fail(`${at} KIM-001 collection exhibits must carry a visualAsset`)
  }
}

// Spatial layer: one entry per exhibit, vocabulary-respecting, walkable text scales.
const spatialIds = new Set(spatialExhibits.map((s) => s.exhibitId))
for (const e of exhibitContent) {
  if (!spatialIds.has(e.id)) fail(`[${e.id}] missing spatial entry`)
}
for (const s of spatialExhibits) {
  const at = `[spatial:${s.exhibitId}]`
  if (!ids.has(s.exhibitId)) fail(`${at} does not match an exhibit id`)
  if (!INTERACTION_VOCABULARY.has(s.interactionTechnique))
    fail(`${at} technique '${s.interactionTechnique}' outside approved vocabulary`)
  if (s.shortLabel.split(/\s+/).length > 8) fail(`${at} shortLabel exceeds 8 words: '${s.shortLabel}'`)
  if (!s.yearMarkerText.includes(String(s.placement.year))) fail(`${at} yearMarkerText missing the year`)
  const sentences = s.proximityIntro.split(/(?<=[.!?])\s+/).filter(Boolean).length
  if (sentences < 1 || sentences > 2) fail(`${at} proximityIntro must be 1–2 sentences (found ${sentences})`)
  if (!s.oneSentenceImpact.trim()) fail(`${at} empty oneSentenceImpact`)

  // Segment placement: anchors must be real, year- and domain-consistent.
  const p = s.placement
  if (p.placementAnchor !== null) {
    if (!VALID_ANCHORS.has(p.placementAnchor)) fail(`${at} unknown placementAnchor: ${p.placementAnchor}`)
    const m = /^EXHIBIT_(D[123])_(\d{4})$/.exec(p.placementAnchor)
    if (!m) {
      fail(`${at} placementAnchor malformed: ${p.placementAnchor}`)
    } else {
      const hall = m[1] as SegmentHall
      const anchorYear = Number(m[2])
      if (anchorYear !== p.year) fail(`${at} anchor year ${anchorYear} != exhibit year ${p.year}`)
      if (domainOfHall[hall] !== p.domain) fail(`${at} anchor hall ${hall} is ${domainOfHall[hall]}, exhibit says ${p.domain}`)
      if (!p.worldPosition) {
        fail(`${at} anchored exhibit missing worldPosition`)
      } else {
        const [wx, wy, wz] = p.worldPosition
        const ex = (anchorYear - 2026) * 3.6
        if (Math.abs(wx - ex) > 1e-6) fail(`${at} worldPosition x ${wx} != (year-2026)*3.6 = ${ex}`)
        if (Math.abs(wy - 0.95) > 1e-6) fail(`${at} worldPosition y ${wy} != 0.95 (plinth top)`)
        if (Math.abs(wz - HALL_Z[hall]) > 1e-6) fail(`${at} worldPosition z ${wz} != ${HALL_Z[hall]} for ${hall}`)
      }
    }
  } else if (p.worldPosition !== null) {
    fail(`${at} worldPosition set without a placementAnchor`)
  }
}

// Anchor uniqueness: two exhibits must not claim the same bay.
const claimed = new Map<string, string>()
for (const s of spatialExhibits) {
  if (!s.placement.placementAnchor) continue
  const prev = claimed.get(s.placement.placementAnchor)
  if (prev) fail(`anchor ${s.placement.placementAnchor} claimed by both ${prev} and ${s.exhibitId}`)
  claimed.set(s.placement.placementAnchor, s.exhibitId)
}

// Environmental moments must reference real segment anchors.
for (const m of segmentMoments) {
  if (m.trigger.kind === 'anchor' && !MOMENT_ANCHORS.has(m.trigger.anchor))
    fail(`[moment:${m.id}] unknown anchor ${m.trigger.anchor}`)
}

// Narrative: every exhibit has a first-open acknowledgement.
const ackIds = new Set(discoveryAcknowledgements.map((a) => a.exhibitId))
for (const e of exhibitContent) {
  if (!ackIds.has(e.id)) fail(`[${e.id}] missing discovery acknowledgement`)
}

if (errors.length) {
  console.error(`CONTENT VALIDATION FAILED — ${errors.length} problem(s):`)
  for (const e of errors) console.error('  ✗ ' + e)
  process.exit(1)
}
console.log(`CONTENT VALIDATION PASSED — ${exhibitContent.length} exhibits, ${spatialExhibits.length} spatial entries, ${discoveryAcknowledgements.length} acknowledgements. firstSlice=${firstSliceExhibitId}`)
