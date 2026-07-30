// Cross-decision resolution — spec §5.
//   5.1 Order-set consolidation (G-4) — group pending tests by specimen; ONE set.
//   5.2 Tissue conflict (G-3).
//   5.3 Timing summary (G-7).
//   5.4 Completeness verdict — the headline.
// Pure: (evaluated decisions, patient, today) → structured summaries.

import { STATUS, SPECIMEN } from './status.js'
import { combinedTurnaround, tissueConflict } from './globalRules.js'

const PENDING = (d) => d.status === STATUS.PENDING

// Fixed bucket presentation order.
const BUCKET_ORDER = [
  SPECIMEN.TUMOR_RNA,
  SPECIMEN.GERMLINE,
  SPECIMEN.TISSUE_IHC,
  SPECIMEN.TISSUE_NGS,
  SPECIMEN.CTDNA,
]

// Human labels for the buckets (spec §5.1).
const BUCKET_LABEL = {
  [SPECIMEN.TUMOR_RNA]: 'Tumor RNA — recurrence assay (D1)',
  [SPECIMEN.GERMLINE]: 'Germline — blood/saliva, independent of tumor specimen (D2)',
  [SPECIMEN.TISSUE_IHC]: 'Tissue IHC — HER2 reassessment (D3), PD-L1 (D6)',
  [SPECIMEN.TISSUE_NGS]: 'Tissue NGS — PIK3CA/AKT + tumor-agnostic panel (D4 + D7, one panel)',
  [SPECIMEN.CTDNA]: 'ctDNA — ESR1 (D5); PIK3CA if tissue limited (D4)',
}

// ── 5.1 Order-set consolidation (G-4) ────────────────────────────────────────
// Every pending decision contributes to exactly one specimen bucket; D4 and D7
// share TISSUE_NGS, so they collapse into a single panel automatically.
export function consolidateOrderSet(decisions) {
  const groups = new Map()
  for (const d of decisions.filter(PENDING)) {
    const bucket = d.specimen_bucket
    if (!groups.has(bucket)) {
      groups.set(bucket, { specimen_bucket: bucket, label: BUCKET_LABEL[bucket] || bucket, decisions: [], turnarounds: [], notes: [] })
    }
    const g = groups.get(bucket)
    g.decisions.push(d.decision_id)
    for (const t of d.tests || []) {
      if (typeof t.turnaround_days === 'number') g.turnarounds.push(t.turnaround_days)
    }
    if (d.tier2?.note) g.notes.push(`${d.decision_id}: ${d.tier2.note}`)
  }
  return BUCKET_ORDER.filter((b) => groups.has(b)).map((b) => {
    const g = groups.get(b)
    return {
      specimen_bucket: g.specimen_bucket,
      label: g.label,
      decisions: g.decisions,
      combined_turnaround_days: combinedTurnaround(g.turnarounds),
      notes: g.notes,
    }
  })
}

// ── 5.2 Tissue conflict (G-3) ────────────────────────────────────────────────
// Tissue-consuming = IHC or NGS buckets. When >1 is pending and tissue is
// scarce, name the competing decisions, propose the ctDNA-eligible subset, and
// identify which genuinely require tissue (D3, D6 — IHC-only, never ctDNA).
const TISSUE_BUCKETS = new Set([SPECIMEN.TISSUE_IHC, SPECIMEN.TISSUE_NGS])
const IHC_ONLY_DECISIONS = new Set(['D3', 'D6'])
const CTDNA_ELIGIBLE_DECISIONS = new Set(['D4', 'D5'])

export function tissueConflictReport(decisions, patient) {
  const tissueDecisions = decisions.filter((d) => PENDING(d) && TISSUE_BUCKETS.has(d.specimen_bucket)).map((d) => d.decision_id)
  const base = tissueConflict(patient, tissueDecisions)
  if (!base) return null
  return {
    ...base,
    ctdna_eligible_subset: tissueDecisions.filter((id) => CTDNA_ELIGIBLE_DECISIONS.has(id)),
    tissue_required: tissueDecisions.filter((id) => IHC_ONLY_DECISIONS.has(id)),
  }
}

// ── 5.3 Timing summary (G-7) ─────────────────────────────────────────────────
// One line per pending decision: turnaround vs. treatment_start_target_date.
export function timingSummary(decisions, patient) {
  const lines = decisions.filter(PENDING).map((d) => {
    const flaggedTests = (d.tests || []).filter((t) => t.timing_flag)
    const turnarounds = (d.tests || []).map((t) => t.turnaround_days).filter((x) => typeof x === 'number')
    const turnaround = combinedTurnaround(turnarounds)
    if (d.tier === 'TIER_2') {
      return { decision_id: d.decision_id, turnaround_days: null, flagged: false, note: 'Turnaround not modeled (Tier 2 — trigger only).' }
    }
    return {
      decision_id: d.decision_id,
      turnaround_days: turnaround,
      flagged: flaggedTests.length > 0,
      flagged_tests: flaggedTests.map((t) => t.test_id),
      note: flaggedTests.length > 0 ? 'One or more assays may return after the target treatment-start date (G-7).' : null,
    }
  })
  const timing_risks = lines.filter((l) => l.flagged)
  return { lines, timing_risks }
}

// ── 5.4 Completeness verdict — the headline output ───────────────────────────
// A clean count is only trustworthy when every decision was actually evaluable.
// If any decision is INDETERMINATE (missing data) or SETTING_NOT_COVERED (out of
// scope), the zero counts are not findings — they are gaps. `fully_evaluated`
// tells the UI whether to trust the count or lead with the blocking reason.
// Zero is a finding; unknown is not.
export function completenessVerdict(decisions, tissueConflicts, timingRisks) {
  const pending = decisions.filter(PENDING)
  const indeterminate = decisions.filter((d) => d.status === STATUS.INDETERMINATE)
  const settingNotCovered = decisions.filter((d) => d.status === STATUS.SETTING_NOT_COVERED)

  const n = pending.length
  const m = pending.filter((d) => d.omission_flag).length
  const k = timingRisks.length
  const j = tissueConflicts ? 1 : 0

  const blockers = [
    ...indeterminate.map((d) => ({ decision_id: d.decision_id, kind: 'indeterminate', field: d.missing_field })),
    ...settingNotCovered.map((d) => ({ decision_id: d.decision_id, kind: 'setting_not_covered' })),
  ]
  const fully_evaluated = blockers.length === 0

  // Distinct blocking reasons for the UI to show in place of suppressed zeros.
  const blocking_reasons = []
  if (settingNotCovered.length > 0) {
    blocking_reasons.push(
      `${settingNotCovered.map((d) => d.decision_id).join(', ')}: setting not covered (locally advanced / neoadjuvant out of scope, §8 item 7)`,
    )
  }
  const indetByField = indeterminate.filter((d) => d.missing_field)
  if (indetByField.length > 0) {
    blocking_reasons.push(
      `${indetByField.map((d) => `${d.decision_id} (needs ${d.missing_field})`).join(', ')}: cannot evaluate — missing data`,
    )
  }
  const indetNoField = indeterminate.filter((d) => !d.missing_field)
  if (indetNoField.length > 0) {
    blocking_reasons.push(`${indetNoField.map((d) => d.decision_id).join(', ')}: cannot evaluate`)
  }

  return {
    n_pending: n,
    m_unordered: m,
    k_timing_risks: k,
    j_tissue_conflicts: j,
    indeterminate_count: indeterminate.length,
    setting_not_covered_count: settingNotCovered.length,
    fully_evaluated,
    blockers,
    blocking_reasons,
    headline: `${n} decisions pending · ${m} with no test ordered · ${k} timing risks · ${j} tissue conflicts`,
  }
}
