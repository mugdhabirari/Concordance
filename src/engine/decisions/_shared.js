// Shared helpers for decision trigger construction.

import { deriveSubtype, isUnknown } from '../../data/patientModel.js'
import { IMPLEMENTATION_STATUS } from '../status.js'
import { TRI_UNKNOWN } from '../triLogic.js'

// A trigger condition spec for `subtype == <expected>`. subtype is derived
// (§2.8); when it cannot be derived (INDETERMINATE), the condition is 'unknown'
// and we name the receptor field that is missing — never infer a subtype.
export function subtypeCondition(patient, expected) {
  const subtype = deriveSubtype(patient)
  let met
  let field = 'er_status'
  if (subtype === 'INDETERMINATE') {
    met = TRI_UNKNOWN
    field = ['er_status', 'her2_status', 'pr_status'].find((f) => isUnknown(patient[f])) || 'er_status'
  } else {
    met = subtype === expected
  }
  // subtype is an applicability gate: a definite mismatch means the decision
  // does not apply; an indeterminate subtype must surface as INDETERMINATE.
  return { kind: 'applicability', condition: `subtype == ${expected}`, field, patient_value: subtype, met }
}

// The standard Tier-2 disabled response for eligibility/fit/timing/per-test
// logic. No Tier-2 decision may emit an assay recommendation (spec §9.9, §1.1).
export function tier2NotImplemented(reason) {
  return {
    status: IMPLEMENTATION_STATUS.NOT_IMPLEMENTED,
    disabled: true,
    reason:
      reason ||
      'Test selection guidance not yet available (knowledge base incomplete). Tier 2 — trigger only (spec §1.1).',
  }
}
