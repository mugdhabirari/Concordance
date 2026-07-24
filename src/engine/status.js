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
}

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
