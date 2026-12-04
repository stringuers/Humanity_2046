import { exhibitContent, firstSliceExhibitId } from '@/content/exhibits'
import { artifacts } from './artifacts'
import { requireContentCatalog } from '@/engine/contentValidation'

/** Curated handoff, validated independently from legacy spatial asset anchors. */
export const curatedExhibits = requireContentCatalog(exhibitContent, artifacts.map((artifact) => artifact.id))
export const curatedExhibitById = new Map(curatedExhibits.map((exhibit) => [exhibit.id, exhibit]))
export const firstSliceExhibit = curatedExhibitById.get(firstSliceExhibitId)!

// Placement is intentionally not guessed: the walk renderer binds these records
// to validated segment anchors. The legacy six-object scene remains intact.
