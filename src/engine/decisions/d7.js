// D7 — Tumor-agnostic options  ·  TIER 2 — TRIGGER ONLY
// Spec §4/D7. "Anything that works regardless of subtype?"
//
// Scope (spec build note): implement trigger() and the fold-into-D4-panel
// consolidation rule (G-4). No separate assay knowledge required — that
// consolidation IS the recommendation. These are the forgettable-because-rare
// targets (MSI-high/dMMR, TMB-high, NTRK fusion).

import { cmpEq, cmpGte, resolveTrigger } from '../triLogic.js'
import { tier2NotImplemented } from './_shared.js'
import { TIER, SPECIMEN } from '../status.js'

export const meta = {
  id: 'D7',
  rule_id: 'D7-TRIGGER',
  tier: TIER.TWO,
  setting_routed: true,
  question: 'Anything that works regardless of subtype (MSI-high, TMB-high, NTRK)?',
  title: 'Tumor-agnostic options',
  specimen_bucket: SPECIMEN.TISSUE_NGS,
  omission_signature: 'a refractory patient never comprehensively profiled',
  kb_source_ids: [],
  tier2_note: 'Comprehensive profiling pending / none on record. Fold into the D4 NGS panel — do not order separately.',
  analytes: 'MSI-high / dMMR, TMB-high, NTRK fusion (individually rare in breast cancer)',
}

// ── trigger() — spec §4/D7 ───────────────────────────────────────────────────
export function trigger(patient) {
  const specs = [
    { kind: 'applicability', condition: 'setting == metastatic', field: 'setting', patient_value: patient.setting, met: cmpEq(patient.setting, 'metastatic') },
    { kind: 'applicability', condition: 'current_line_of_therapy >= 2', field: 'current_line_of_therapy', patient_value: patient.current_line_of_therapy, met: cmpGte(patient.current_line_of_therapy, 2) },
    { kind: 'state', condition: 'somatic_ngs_done == none', field: 'somatic_ngs_done', patient_value: patient.somatic_ngs_done, met: cmpEq(patient.somatic_ngs_done, 'none') },
  ]
  return resolveTrigger(specs)
}

// ── consolidation() — G-4 (sourced) ──────────────────────────────────────────
// Do not surface as standalone orders; fold into the same comprehensive panel
// as D4. A separate NTRK order is a workflow failure.
export function consolidation() {
  return {
    rule_id: 'G-4',
    fold_into: 'D4',
    reason:
      'These rare targets are captured by the same comprehensive NGS panel as D4. Order one panel, not separate ' +
      'single-analyte tests (a separate NTRK order is a workflow failure).',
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
