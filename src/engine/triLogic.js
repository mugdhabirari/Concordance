// Three-valued logic: true, false or 'unknown'.
//
// A comparison against a blank field is neither true nor false. Keeping that explicit is
// what stops a gap in the record from looking like a "no".

import { UNKNOWN, isUnknown } from '../data/patientModel.js'

export const TRI_UNKNOWN = UNKNOWN // 'unknown'

export function cmpEq(value, expected) {
  if (isUnknown(value)) return TRI_UNKNOWN
  return value === expected
}

export function cmpIn(value, allowed) {
  if (isUnknown(value)) return TRI_UNKNOWN
  return allowed.includes(value)
}

export function cmpGt(value, threshold) {
  if (isUnknown(value)) return TRI_UNKNOWN
  const n = Number(value)
  if (Number.isNaN(n)) return TRI_UNKNOWN
  return n > threshold
}

// True if any part is true. Unknown only when nothing has settled it.
export function triOr(...vals) {
  if (vals.some((v) => v === true)) return true
  if (vals.some((v) => v === TRI_UNKNOWN)) return TRI_UNKNOWN
  return false
}
