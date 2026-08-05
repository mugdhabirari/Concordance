// D3 — HER2-low / ultralow reassessment  ·  TIER 2 — TRIGGER ONLY
// Spec §4/D3. "This says HER2-negative — but where on the spectrum?"
//
// Scope (spec build note): implement trigger() and the stale-result detection
// only. Do NOT implement the IHC-score-to-category mapping (§8 item 6, ultralow
// definition needs CAP/ASCO confirmation) — flagging "not reassessed" is safe;
// assigning a category is not.

import { cmpEq, resolveTrigger, TRI_UNKNOWN } from '../triLogic.js'
import { isUnknown } from '../../data/patientModel.js'
import { tier2NotImplemented } from './_shared.js'
import { TIER, SPECIMEN } from '../status.js'

export const meta = {
  id: 'D3',
  rule_id: 'D3-TRIGGER',
  tier: TIER.TWO,
  setting_routed: true,
  question: 'This says HER2-negative — but where on the spectrum (low / ultralow)?',
  title: 'HER2-low / ultralow reassessment',
  specimen_bucket: SPECIMEN.TISSUE_IHC,
  omission_signature: 'stale-result trap — HER2 filed "negative" before low/ultralow carried therapeutic weight',
  kb_source_ids: [],
  tier2_note: 'HER2 status not reassessed for low/ultralow. Category assignment not built (ultralow definition unsourced, §8 item 6).',
  specimen_constraint: 'Tissue IHC only — never ctDNA. Reassessment is often re-reading existing IHC, not a new specimen.',
  disabled_criteria: {
    rule: 'IHC-score → low/ultralow category mapping (IHC 0 faint → ULTRALOW; 1+ → LOW; 2+/ISH- → LOW).',
    reason: 'Spec §8 item 6: the operational ultralow definition must be confirmed against current CAP/ASCO guidance. Not applied.',
  },
}

// ── trigger() — spec §4/D3 ───────────────────────────────────────────────────
// PENDING_D3 = setting == metastatic AND her2_status IN (negative, unknown)
//              AND her2_reassessed_for_low == FALSE.
// NOTE: here `unknown` HER2 is an AFFIRMATIVE trigger value (a HER2 status that
// is unknown warrants reassessment), not a missing-data block — so this one
// condition intentionally treats unknown as met=true.
export function trigger(patient) {
  const her2 = patient.her2_status
  const her2Met = isUnknown(her2) ? true : her2 === 'negative'
  const specs = [
    { kind: 'applicability', condition: 'setting == metastatic', field: 'setting', patient_value: patient.setting, met: cmpEq(patient.setting, 'metastatic') },
    { kind: 'applicability', condition: 'her2_status IN (negative, unknown)', field: 'her2_status', patient_value: her2, met: her2Met },
    { kind: 'state', condition: 'her2_reassessed_for_low == FALSE', field: 'her2_reassessed_for_low', patient_value: patient.her2_reassessed_for_low, met: reassessedFalse(patient) },
  ]
  return resolveTrigger(specs)
}

function reassessedFalse(patient) {
  const v = patient.her2_reassessed_for_low
  if (isUnknown(v)) return TRI_UNKNOWN
  return v === false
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
