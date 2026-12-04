import { exhibitContent, firstSliceExhibitId } from '@/content/exhibits'
import { artifacts } from './artifacts'
import { requireContentCatalog } from '@/engine/contentValidation'

/**
 * Curated dossiers are validated against legacy artifact ids that they do not replace.
 * `golden-eye` is the same discovery in both catalogues (KIM-002 enriches the legacy record);
 * treating that shared id as a collision prevented the museum from mounting.
 */
const replacedLegacyIds = new Set(exhibitContent.map((exhibit) => exhibit.id))
const reservedLegacyIds = artifacts.map((artifact) => artifact.id).filter((id) => !replacedLegacyIds.has(id))
export const curatedExhibits = requireContentCatalog(exhibitContent, reservedLegacyIds)
export const curatedExhibitById = new Map(curatedExhibits.map((exhibit) => [exhibit.id, exhibit]))
export const firstSliceExhibit = curatedExhibitById.get(firstSliceExhibitId)!

// Placement is intentionally not guessed: the walk renderer binds these records
// to validated segment anchors. The legacy six-object scene remains intact.
