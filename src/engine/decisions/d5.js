// D5 — Endocrine resistance mechanism  ·  TIER 2 — TRIGGER ONLY
// Spec §4/D5. "Why did endocrine therapy stop working?"
// The only decision with a hard temporal dependency; highest-priority Tier 2.
//
// Scope (spec build note): implement trigger(), the per-progression reset (G-8),
// and the ctDNA modality rule — all sourced and high-value. The omission
// signature (a "tested" flag carried forward across progressions) is catchable
// without any assay-selection knowledge.
//
// CON-017: trigger/G-8 signals resolve from structured progression_events and
// molecular_tests when those collections are present, including explicit [].
// Legacy booleans remain fallback-only. This is data-authority migration, not
// assay selection, eligibility, fit, or timing.

import { cmpEq, resolveTrigger } from '../triLogic.js'
import { subtypeCondition, tier2NotImplemented } from './_shared.js'
import { esr1ReopensOnProgression } from '../globalRules.js'
import { resolveEsr1TestedThisProgression, resolveProgressingOnEndocrineTherapy } from '../d5History.js'
import { TIER, SPECIMEN } from '../status.js'

export const meta = {
  id: 'D5',
  rule_id: 'D5-TRIGGER',
  tier: TIER.TWO,
  setting_routed: true,
  question: 'Why did endocrine therapy stop working (ESR1)?',
  title: 'Endocrine resistance mechanism',
  specimen_bucket: SPECIMEN.CTDNA,
  omission_signature: 'ESR1 recorded "already tested" from a prior line — current progression untested',
  kb_source_ids: [],
  tier2_note: 'ESR1 testing pending for this progression. Assay selection not built.',
}

// ── trigger() — spec §4/D5 ───────────────────────────────────────────────────
// PENDING_D5 = metastatic AND HR+/HER2− AND progressing_on_endocrine_therapy
//              AND esr1_tested_this_progression == FALSE.
export function trigger(patient) {
  const progressingOnEndocrineTherapy = resolveProgressingOnEndocrineTherapy(patient)
  const esr1TestedThisProgression = resolveEsr1TestedThisProgression(patient)
  const specs = [
    { kind: 'applicability', condition: 'setting == metastatic', field: 'setting', patient_value: patient.setting, met: cmpEq(patient.setting, 'metastatic') },
    subtypeCondition(patient, 'HR_POS_HER2_NEG'),
    { kind: 'applicability', condition: 'progressing_on_endocrine_therapy == TRUE', field: 'progressing_on_endocrine_therapy', patient_value: progressingOnEndocrineTherapy, met: cmpEq(progressingOnEndocrineTherapy, true) },
    { kind: 'state', condition: 'esr1_tested_this_progression == FALSE', field: 'esr1_tested_this_progression', patient_value: esr1TestedThisProgression, met: cmpEq(esr1TestedThisProgression, false) },
  ]
  return resolveTrigger(specs)
}

// ── perProgressionReset() — G-8 (sourced) ────────────────────────────────────
// ESR1 is per-progression; a new progression with the flag false (re)opens the
// decision. This is the omission the tool exists to catch here.
export function perProgressionReset(patient) {
  return {
    rule_id: 'G-8',
    reopens: esr1ReopensOnProgression(patient),
    reason:
      'ESR1 mutations are acquired under endocrine (esp. AI) pressure; test AT progression and RE-TEST at each ' +
      'subsequent progression. `esr1_tested_this_progression` is per-progression, never a once-ever flag.',
  }
}

// ── modality() — sourced (spec §4/D5) ────────────────────────────────────────
export function modality() {
  return {
    rule_id: 'D5-modality',
    preferred: 'ctDNA',
    notes: [
      'ctDNA preferred — the mutation is often subclonal and may be absent from an older tissue block.',
      'Archival tissue is the wrong specimen here.',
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
