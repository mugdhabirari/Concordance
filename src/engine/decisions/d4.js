// D4 — Targetable alteration in metastatic HR+/HER2−  ·  TIER 2 — TRIGGER ONLY
// Spec §4/D4. "Is there a PI3K/AKT-pathway target?"
//
// Scope (spec build note): implement trigger() and the tissue-vs-ctDNA modality
// rule (both sourced). Do NOT implement panel selection or vendor comparison —
// no panel-level knowledge base exists.

import { cmpEq, resolveTrigger } from '../triLogic.js'
import { subtypeCondition, tier2NotImplemented } from './_shared.js'
import { TIER, SPECIMEN } from '../status.js'

export const meta = {
  id: 'D4',
  rule_id: 'D4-TRIGGER',
  tier: TIER.TWO,
  setting_routed: true,
  question: 'Is there a PI3K/AKT-pathway target?',
  title: 'Targetable alteration in metastatic HR+/HER2−',
  specimen_bucket: SPECIMEN.TISSUE_NGS,
  omission_signature: 'PENDING_D4 in a patient on 2nd-line endocrine therapy never profiled',
  kb_source_ids: [],
  tier2_note: 'Somatic profiling pending / none on record. Panel selection not built (no panel-level KB).',
  analytes: 'PIK3CA (~35–40% of this subtype), AKT1, PTEN',
}

// ── trigger() — spec §4/D4 ───────────────────────────────────────────────────
export function trigger(patient) {
  const specs = [
    { kind: 'applicability', condition: 'setting == metastatic', field: 'setting', patient_value: patient.setting, met: cmpEq(patient.setting, 'metastatic') },
    subtypeCondition(patient, 'HR_POS_HER2_NEG'),
    { kind: 'state', condition: 'somatic_ngs_done == none', field: 'somatic_ngs_done', patient_value: patient.somatic_ngs_done, met: cmpEq(patient.somatic_ngs_done, 'none') },
  ]
  return resolveTrigger(specs)
}

// ── modality() — sourced (spec §4/D4) ────────────────────────────────────────
// Tissue-vs-ctDNA rule. Not an assay recommendation — a specimen-strategy note.
export function modality(patient) {
  const scarce = patient.tissue_adequacy === 'limited' || patient.tissue_adequacy === 'exhausted'
  return {
    rule_id: 'D4-modality',
    preferred: scarce ? 'ctDNA' : 'tissue',
    notes: [
      scarce ? 'Tissue limited/exhausted → ctDNA preferred.' : 'Tissue adequate → tissue NGS acceptable.',
      'ctDNA negative for PIK3CA does not exclude it — reflex to tissue.',
      'Prefer a metastatic-site specimen where feasible — alterations may be absent in the primary.',
    ],
  }
}

export function eligibility() {
  return tier2NotImplemented()
}
export function fit() {
  return tier2NotImplemented()
}
export function timing() {
  return tier2NotImplemented()
}
