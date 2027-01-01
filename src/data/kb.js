// KB loaders — the only place the raw knowledge-base JSON enters the app.
// Nothing here interprets clinical content; it only exposes the sourced data
// so the engine can read facts and source IDs from it. Per BUILD_BRIEF:
// "Every displayed statement carries a kb_source_id. No source, no display."
//
// Source of truth files live in ../../files and are imported verbatim.
import recurrenceAssaysKb from '../../files/recurrence_assays_kb.json'
import breastCancerKb from '../../files/breast_cancer_kb.json'
import { EVIDENCE_KB_SNAPSHOT } from './evidence.js'

export {
  EVIDENCE_SOURCES,
  EVIDENCE_CLAIMS,
  EVIDENCE_RULES,
  EVIDENCE_TESTS,
  EVIDENCE_KB_SNAPSHOT,
  EVIDENCE_REGISTRY,
  loadEvidenceRegistry,
  validateLoadedEvidenceRegistry,
  provenanceForRule,
  validateEvidenceRegistry,
} from './evidence.js'

export { recurrenceAssaysKb, breastCancerKb }

// Source descriptions used by the recurrence-assay records.
export const KB_SOURCES = recurrenceAssaysKb.meta.sources

// Snapshot / version stamp, surfaced on every session output.
export const KB_VERSION = {
  recurrence_assays: recurrenceAssaysKb.meta.snapshot_date,
  breast_cancer: breastCancerKb.meta.snapshot,
  spec: 'test table (src/engine/testTable.js, December 2026)',
  evidence: EVIDENCE_KB_SNAPSHOT.kb_version,
  evidence_review_status: EVIDENCE_KB_SNAPSHOT.review_status,
}

// Look up a test record from the recurrence-assay KB by id.
export function getAssay(id) {
  return recurrenceAssaysKb.tests.find((t) => t.id === id) || null
}

// Resolve a set of source ids (e.g. ['S4','S5']) to their descriptive strings.
export function resolveSources(ids = []) {
  return ids
    .filter((id) => KB_SOURCES[id])
    .map((id) => ({ id, description: KB_SOURCES[id] }))
}
