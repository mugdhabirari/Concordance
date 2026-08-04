// Shared engine enums — the vocabulary of the output contract.

// Patient-specific decision state. Missing information is distinct from malformed or
// contradictory input, and implementation completeness is represented separately below.
export const STATUS = {
  PENDING: 'PENDING',
  POTENTIALLY_PENDING: 'POTENTIALLY_PENDING',
  NEEDS_INFORMATION: 'NEEDS_INFORMATION',
  RESOLVED: 'RESOLVED',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  CLOSED_BY_UTILITY: 'CLOSED_BY_UTILITY',
  OUTSIDE_SCOPE: 'OUTSIDE_SCOPE',
  INDETERMINATE: 'INDETERMINATE',
}

// Product implementation state. Never use NOT_IMPLEMENTED as a patient decision status.
export const IMPLEMENTATION_STATUS = {
  IMPLEMENTED: 'IMPLEMENTED',
  PARTIALLY_IMPLEMENTED: 'PARTIALLY_IMPLEMENTED',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
}

// Per-test eligibility for implemented sections.
export const ELIGIBILITY = {
  ELIGIBLE: 'ELIGIBLE',
  NOT_ELIGIBLE: 'NOT_ELIGIBLE',
  INDETERMINATE: 'INDETERMINATE',
}

export const URGENCY = {
  ROUTINE: 'ROUTINE',
  HIGH: 'HIGH',
}

export const TIMING_FLAG = {
  OK: null,
  LATE: 'RESULT_MAY_ARRIVE_AFTER_DECISION_POINT',
}

export const TIER = {
  ONE: 'TIER_1',
  TWO: 'TIER_2',
}

export const SPECIMEN = {
  TISSUE_IHC: 'TISSUE_IHC',
  TISSUE_NGS: 'TISSUE_NGS',
  CTDNA: 'CTDNA',
  GERMLINE: 'GERMLINE',
  TUMOR_RNA: 'TUMOR_RNA',
}
