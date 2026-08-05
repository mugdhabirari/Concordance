// D2 — Hereditary predisposition  ·  TIER 2 — TRIGGER ONLY
// Spec §4/D2. "Is this germline — and does it change surgery, systemic therapy,
// and the family?"
//
// Scope (spec build note + §1.1): implement the pending/unordered detection and
// the surgery-timing urgency flag — both sourced and safe. Do NOT implement the
// simplified NCCN risk-criteria OR-clause: it is §8 item 1 (unresolved, requires
// current-NCCN sourcing), so it is DISABLED here, not implemented (prime
// directive). See disabled_criteria below and the BUILD_LOG DECISIONS entry.

import { cmpEq } from '../triLogic.js'
import { resolveTrigger } from '../triLogic.js'
import { tier2NotImplemented } from './_shared.js'
import { URGENCY, TIER, SPECIMEN } from '../status.js'

export const meta = {
  id: 'D2',
  rule_id: 'D2-TRIGGER',
  tier: TIER.TWO,
  question: 'Is this germline — and does it change surgery, systemic therapy, and the family?',
  title: 'Hereditary predisposition',
  specimen_bucket: SPECIMEN.GERMLINE,
  omission_signature: 'PENDING_D2 == TRUE (especially when D1 ordered and D2 not)',
  kb_source_ids: [],
  tier2_note: 'Germline testing pending / not on record. Panel selection and eligibility not built (KB incomplete).',
  disabled_criteria: {
    rule: 'Simplified risk-criteria OR-clause (age<=50, TNBC, significant family history, prior breast ca, male sex, founder ancestry, metastatic).',
    reason:
      'Spec §8 item 1: these are simplified stand-ins for current NCCN criteria and must be sourced before implementation. ' +
      'Not applied — implementing narrowing criteria from model knowledge could miss patients who warrant germline testing (a missed omission). ' +
      'Trigger therefore fires for any confirmed diagnosis with no germline test on record (the fully-sourced core; spec §1.1).',
  },
}

// ── trigger() — sourced core only ────────────────────────────────────────────
// PENDING_D2 (as built) = diagnosis_confirmed == TRUE AND germline_testing_done == none.
// (Diagnosis is also enforced globally by G-2 in the evaluator.)
export function trigger(patient) {
  const specs = [
    { kind: 'applicability', condition: 'diagnosis_confirmed == TRUE', field: 'diagnosis_confirmed', patient_value: patient.diagnosis_confirmed, met: cmpEq(patient.diagnosis_confirmed, true) },
    { kind: 'state', condition: 'germline_testing_done == none', field: 'germline_testing_done', patient_value: patient.germline_testing_done, met: cmpEq(patient.germline_testing_done, 'none') },
  ]
  return resolveTrigger(specs)
}

// ── surgeryUrgency() — sourced (spec §4/D2 timing) ───────────────────────────
// The sharpest timing dependency in the system: a germline result may alter
// surgical extent; ordering after surgery forecloses that option.
export function surgeryUrgency(patient) {
  if (patient.surgery_planned === true && patient.germline_testing_done === 'none') {
    return {
      urgency: URGENCY.HIGH,
      rule_id: 'D2-timing',
      reason:
        'A germline result may alter surgical extent. Ordering after surgery forecloses that option.',
    }
  }
  return { urgency: URGENCY.ROUTINE, rule_id: 'D2-timing', reason: null }
}

// ── Tier-2 disabled paths ────────────────────────────────────────────────────
// Eligibility note is partially sourced (germline needs blood/saliva; a tumor
// NGS panel does not substitute — spec §4/D2). We surface that constraint as a
// specimen note but do NOT implement panel selection.
export const specimen_constraint =
  'Germline testing requires a blood or saliva specimen. A tumor NGS panel does not substitute — ' +
  'somatic panels may incidentally flag BRCA variants but cannot establish germline status.'

export function eligibility() {
  return tier2NotImplemented()
}
export function fit() {
  return tier2NotImplemented()
}
export function timing() {
  return tier2NotImplemented()
}
