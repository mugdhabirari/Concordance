// D6 — Immunotherapy in metastatic TNBC  ·  TIER 2 — TRIGGER ONLY
// Spec §4/D6. "Is this patient a PD-L1 candidate?"
//
// Scope (spec build note): implement trigger() and the tissue-IHC-only
// constraint. Do NOT implement assay-to-agent mapping (§8 item 4, agent-specific
// and unsourced). Display the warning that PD-L1 assays are not interchangeable
// across agents; do not attempt to say which one applies.

import { cmpEq, resolveTrigger } from '../triLogic.js'
import { subtypeCondition, tier2NotImplemented } from './_shared.js'
import { TIER, SPECIMEN } from '../status.js'

export const meta = {
  id: 'D6',
  rule_id: 'D6-TRIGGER',
  tier: TIER.TWO,
  setting_routed: true,
  question: 'Is this patient a PD-L1 candidate?',
  title: 'Immunotherapy in metastatic TNBC',
  specimen_bucket: SPECIMEN.TISSUE_IHC,
  omission_signature: 'metastatic TNBC without PD-L1 — few alternative targets',
  kb_source_ids: [],
  tier2_note: 'PD-L1 testing pending / none on record. Assay-to-agent mapping not built (§8 item 4).',
  specimen_constraint: 'IHC only, never ctDNA.',
  interchangeability_warning:
    'PD-L1 assays are drug-specific and antibody-clone-specific — results are NOT interchangeable across agents. ' +
    'This build does not assert which assay corresponds to an intended agent.',
  disabled_criteria: {
    rule: 'Assay/agent (antibody-clone) mapping.',
    reason: 'Spec §8 item 4: assay-specific and agent-specific; requires per-agent sourcing. Not applied.',
  },
}

// ── trigger() — spec §4/D6 ───────────────────────────────────────────────────
export function trigger(patient) {
  const specs = [
    { kind: 'applicability', condition: 'setting == metastatic', field: 'setting', patient_value: patient.setting, met: cmpEq(patient.setting, 'metastatic') },
    subtypeCondition(patient, 'TNBC'),
    { kind: 'state', condition: 'pdl1_done == FALSE', field: 'pdl1_done', patient_value: patient.pdl1_done, met: cmpEq(patient.pdl1_done, false) },
  ]
  return resolveTrigger(specs)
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
