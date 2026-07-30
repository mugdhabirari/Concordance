// Shared engine enums — the vocabulary of the output contract (spec §6).
// Kept in one place so decisions, global rules, and the session assembler
// all speak the same tokens. No clinical content here.

// Decision status (spec §6, §4).
export const STATUS = {
  PENDING: 'PENDING',
  RESOLVED: 'RESOLVED',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  INDETERMINATE: 'INDETERMINATE',
  CLOSED_BY_UTILITY: 'CLOSED_BY_UTILITY',
  // The patient's disease setting is outside this build's scope entirely
  // (locally advanced / neoadjuvant — spec §8 item 7). Distinct from
  // NOT_APPLICABLE, which means "covered setting, but this decision doesn't
  // apply". Silently returning NOT_APPLICABLE for an uncovered setting would
  // read as "nothing applies", which is unsafe.
  SETTING_NOT_COVERED: 'SETTING_NOT_COVERED',
}

// Disease settings this build does not cover. `locally_advanced` routes into
// the neoadjuvant pathway, explicitly out of scope for v2.0 (spec §8 item 7).
export const UNCOVERED_SETTINGS = ['locally_advanced']

// Per-test eligibility (spec §6).
export const ELIGIBILITY = {
  ELIGIBLE: 'ELIGIBLE',
  NOT_ELIGIBLE: 'NOT_ELIGIBLE',
  INDETERMINATE: 'INDETERMINATE',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED', // Tier 2 — deliberately not built (spec §1.1)
}

// Urgency (spec §6).
export const URGENCY = {
  ROUTINE: 'ROUTINE',
  HIGH: 'HIGH',
}

// Timing flag (spec G-7).
export const TIMING_FLAG = {
  OK: null,
  LATE: 'RESULT_MAY_ARRIVE_AFTER_DECISION_POINT',
}

// Implementation tier (spec §1.1).
export const TIER = {
  ONE: 'TIER_1', // fully implemented
  TWO: 'TIER_2', // trigger-only
}

// Specimen buckets for order-set consolidation (spec §5.1).
export const SPECIMEN = {
  TISSUE_IHC: 'TISSUE_IHC',
  TISSUE_NGS: 'TISSUE_NGS',
  CTDNA: 'CTDNA',
  GERMLINE: 'GERMLINE',
  TUMOR_RNA: 'TUMOR_RNA',
}
