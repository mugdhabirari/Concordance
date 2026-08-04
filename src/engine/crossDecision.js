// Cross-decision resolution. Confirmed D1 recommendations and provisional Tier-2 findings
// remain separate throughout batching and completeness counting.

import { STATUS, SPECIMEN } from './status.js'
import { combinedTurnaround, tissueConflict } from './globalRules.js'

const CONFIRMED_PENDING = (d) => d.decision_status === STATUS.PENDING

const BUCKET_ORDER = [
  SPECIMEN.TUMOR_RNA,
  SPECIMEN.GERMLINE,
  SPECIMEN.TISSUE_IHC,
  SPECIMEN.TISSUE_NGS,
  SPECIMEN.CTDNA,
]

const BUCKET_LABEL = {
  [SPECIMEN.TUMOR_RNA]: 'Tumor RNA — recurrence assay (D1)',
  [SPECIMEN.GERMLINE]: 'Germline — blood/saliva, independent of tumor specimen (D2)',
  [SPECIMEN.TISSUE_IHC]: 'Tissue IHC — HER2 reassessment (D3), PD-L1 (D6)',
  [SPECIMEN.TISSUE_NGS]: 'Tissue NGS — PIK3CA/AKT + tumor-agnostic panel (D4 + D7, one panel)',
  [SPECIMEN.CTDNA]: 'ctDNA — ESR1 (D5); PIK3CA if tissue limited (D4)',
}

// Only fully implemented, confirmed recommendations enter the proposed order set.
export function consolidateOrderSet(decisions) {
  const groups = new Map()
  for (const d of decisions.filter(CONFIRMED_PENDING)) {
    const bucket = d.specimen_bucket
    if (!groups.has(bucket)) {
      groups.set(bucket, {
        specimen_bucket: bucket,
        label: BUCKET_LABEL[bucket] || bucket,
        decisions: [],
        turnarounds: [],
        notes: [],
      })
    }
    const group = groups.get(bucket)
    group.decisions.push(d.decision_id)
    for (const test of d.tests || []) {
      if (typeof test.turnaround_days === 'number') group.turnarounds.push(test.turnaround_days)
    }
  }
  return BUCKET_ORDER.filter((bucket) => groups.has(bucket)).map((bucket) => {
    const group = groups.get(bucket)
    return {
      specimen_bucket: group.specimen_bucket,
      label: group.label,
      decisions: group.decisions,
      combined_turnaround_days: combinedTurnaround(group.turnarounds),
      notes: group.notes,
    }
  })
}

const TISSUE_BUCKETS = new Set([SPECIMEN.TISSUE_IHC, SPECIMEN.TISSUE_NGS])
const IHC_ONLY_DECISIONS = new Set(['D3', 'D6'])
const CTDNA_ELIGIBLE_DECISIONS = new Set(['D4', 'D5'])

// Confirmed tissue conflicts require confirmed proposed orders. Provisional Tier-2 matches
// are review findings, not validated orders, so they cannot create a confirmed conflict.
export function tissueConflictReport(decisions, patient) {
  const tissueDecisions = decisions
    .filter((d) => CONFIRMED_PENDING(d) && TISSUE_BUCKETS.has(d.specimen_bucket))
    .map((d) => d.decision_id)
  const base = tissueConflict(patient, tissueDecisions)
  if (!base) return null
  return {
    ...base,
    ctdna_eligible_subset: tissueDecisions.filter((id) => CTDNA_ELIGIBLE_DECISIONS.has(id)),
    tissue_required: tissueDecisions.filter((id) => IHC_ONLY_DECISIONS.has(id)),
  }
}

export function timingSummary(decisions) {
  const lines = decisions.filter(CONFIRMED_PENDING).map((d) => {
    const flaggedTests = (d.tests || []).filter((test) => test.timing_flag)
    const turnarounds = (d.tests || [])
      .map((test) => test.turnaround_days)
      .filter((days) => typeof days === 'number')
    return {
      decision_id: d.decision_id,
      turnaround_days: combinedTurnaround(turnarounds),
      flagged: flaggedTests.length > 0,
      flagged_tests: flaggedTests.map((test) => test.test_id),
      note: flaggedTests.length > 0
        ? 'One or more assays may return after the target treatment-start date (G-7).'
        : null,
    }
  })
  return { lines, timing_risks: lines.filter((line) => line.flagged) }
}

export function completenessVerdict(decisions, tissueConflictResult, timingRisks) {
  const confirmedPending = decisions.filter((d) => d.decision_status === STATUS.PENDING)
  const potentialPending = decisions.filter((d) => d.decision_status === STATUS.POTENTIALLY_PENDING)
  const needsInformation = decisions.filter((d) => d.decision_status === STATUS.NEEDS_INFORMATION)
  const outsideScope = decisions.filter((d) => d.decision_status === STATUS.OUTSIDE_SCOPE)
  const indeterminate = decisions.filter((d) => d.decision_status === STATUS.INDETERMINATE)

  const confirmed_omissions = confirmedPending.filter((d) => d.omission_flag).length
  const potential_omissions = potentialPending.filter((d) => d.potential_omission_flag).length

  const blockers = [
    ...needsInformation.map((d) => ({
      decision_id: d.decision_id,
      kind: 'needs_information',
      field: d.missing_field,
    })),
    ...outsideScope.map((d) => ({ decision_id: d.decision_id, kind: 'outside_scope' })),
    ...indeterminate.map((d) => ({
      decision_id: d.decision_id,
      kind: 'indeterminate',
      field: d.invalid_field,
    })),
  ]

  const blocking_reasons = [
    ...needsInformation.map((d) =>
      `${d.decision_id}: needs information${d.missing_field ? ` (${d.missing_field})` : ''}`),
    ...outsideScope.map((d) => `${d.decision_id}: pathway outside current scope`),
    ...indeterminate.map((d) =>
      `${d.decision_id}: input is invalid or contradictory${d.invalid_field ? ` (${d.invalid_field})` : ''}`),
  ]

  const needsLabel = needsInformation.length === 1 ? 'decision needs information' : 'decisions need information'
  return {
    confirmed_pending: confirmedPending.length,
    confirmed_omissions,
    potential_pending: potentialPending.length,
    potential_omissions,
    needs_information: needsInformation.length,
    outside_scope: outsideScope.length,
    indeterminate: indeterminate.length,
    timing_risks: timingRisks.length,
    tissue_conflicts: tissueConflictResult ? 1 : 0,
    fully_evaluated: blockers.length === 0,
    blockers,
    blocking_reasons,
    headline:
      `${confirmed_omissions} confirmed ${confirmed_omissions === 1 ? 'omission' : 'omissions'} · ` +
      `${potential_omissions} potential ${potential_omissions === 1 ? 'omission' : 'omissions'} · ` +
      `${needsInformation.length} ${needsLabel}`,
  }
}
