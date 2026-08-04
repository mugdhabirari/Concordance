// Three-valued comparison helpers for decision triggers/gates.
//
// Every field can be unknown (spec §2, G-1). A comparison against an unknown
// field is neither true nor false — it is 'unknown', and a rule that depends on
// it must not conclude. These helpers keep that discipline explicit so no
// decision ever silently treats unknown as false.

import { UNKNOWN, isUnknown } from '../data/patientModel.js'
import { STATUS } from './status.js'

export const TRI_UNKNOWN = UNKNOWN // 'unknown'

// Equality that yields 'unknown' when the patient value is not answered.
export function cmpEq(value, expected) {
  if (isUnknown(value)) return TRI_UNKNOWN
  return value === expected
}

// Membership that yields 'unknown' when the patient value is not answered.
export function cmpIn(value, allowed) {
  if (isUnknown(value)) return TRI_UNKNOWN
  return allowed.includes(value)
}

// Numeric >= for fields stored as strings/numbers; 'unknown' when unanswered
// or non-numeric.
export function cmpGte(value, threshold) {
  if (isUnknown(value)) return TRI_UNKNOWN
  const n = Number(value)
  if (Number.isNaN(n)) return TRI_UNKNOWN
  return n >= threshold
}

export function cmpGt(value, threshold) {
  if (isUnknown(value)) return TRI_UNKNOWN
  const n = Number(value)
  if (Number.isNaN(n)) return TRI_UNKNOWN
  return n > threshold
}

// Three-valued boolean combinators (Kleene logic). 'unknown' propagates only
// when the result is not already forced by a definite operand.
export function triAnd(...vals) {
  if (vals.some((v) => v === false)) return false
  if (vals.some((v) => v === TRI_UNKNOWN)) return TRI_UNKNOWN
  return true
}

export function triOr(...vals) {
  if (vals.some((v) => v === true)) return true
  if (vals.some((v) => v === TRI_UNKNOWN)) return TRI_UNKNOWN
  return false
}

export function triNot(v) {
  if (v === TRI_UNKNOWN) return TRI_UNKNOWN
  return !v
}

// Resolve a list of trigger condition specs into a status + trace (spec §6).
// Each spec: { condition, field, patient_value, met, kind }.
//   met:  true | false | 'unknown'
//   kind: 'applicability' (does this decision apply to this patient at all —
//         setting, subtype, hard exclusions) | 'state' (is the test unordered /
//         is the decision pending). Defaults to 'state'.
//
// Precedence (G-1 — never let an unknown required field disappear as N/A):
//   1. An applicability condition that is definitively FALSE -> NOT_APPLICABLE.
//      Only a genuine exclusion (wrong setting/subtype, DCIS, prior treatment)
//      may drop a decision while other fields are still unknown.
//   2. Any condition UNKNOWN (applicability or state) -> NEEDS_INFORMATION, naming
//      that field. A false STATE condition must NOT mask an unknown here.
//   3. A state condition that is definitively FALSE -> NOT_APPLICABLE (the
//      decision is resolved / not pending).
//   4. Otherwise -> PENDING.
export function resolveTrigger(specs) {
  const trigger_trace = specs.map((s) => ({
    condition: s.condition,
    patient_value: s.patient_value,
    met: s.met,
  }))
  const applicabilityFalse = specs.find((s) => s.kind === 'applicability' && s.met === false)
  if (applicabilityFalse) {
    return { status: STATUS.NOT_APPLICABLE, pending: false, trigger_trace, missing_field: null }
  }
  const firstUnknown = specs.find((s) => s.met === TRI_UNKNOWN)
  if (firstUnknown) {
    return {
      status: STATUS.NEEDS_INFORMATION,
      pending: false,
      trigger_trace,
      missing_field: firstUnknown.field || null,
    }
  }
  const stateFalse = specs.find((s) => s.met === false)
  if (stateFalse) {
    return { status: STATUS.NOT_APPLICABLE, pending: false, trigger_trace, missing_field: null }
  }
  return { status: STATUS.PENDING, pending: true, trigger_trace, missing_field: null }
}
