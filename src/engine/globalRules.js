// Global rules G-1 .. G-9 — spec §3.
//
// These are the cross-decision invariants. The algorithmic rules (G-1, G-2, G-7,
// G-8) are implemented as pure functions here. The cross-decision-orchestration
// rules (G-3 tissue conflict, G-4 batching) expose their core predicates/data
// here and are composed by the cross-decision resolver (T5, spec §5). The
// display-posture rules (G-5, G-6, G-9) expose testable predicates that the UI
// and decisions rely on to keep positions distinct and additive.
//
// PURE: patient/data in -> result out. No I/O, no clock except an injectable
// `today` for G-7 so evaluation is deterministic and testable.

import { isUnknown } from '../data/patientModel.js'
import { STATUS, SPECIMEN, TIMING_FLAG } from './status.js'
import { resolveEsr1TestedThisProgression, resolveProgressingOnEndocrineTherapy } from './d5History.js'

// ── G-1 — No inference on missing data ───────────────────────────────────────
// Any rule needing an unknown field yields NEEDS_INFORMATION, naming the field.
// Never default, never guess.
export function requireFields(patient, fields, { decision, ruleId } = {}) {
  const missing = fields.filter((f) => isUnknown(patient[f]))
  if (missing.length === 0) return { ok: true, missing: [] }
  const first = missing[0]
  return {
    ok: false,
    status: STATUS.NEEDS_INFORMATION,
    missing,
    field: first,
    rule_id: ruleId || 'G-1',
    message: `Cannot evaluate ${decision || 'decision'}: ${first} required. (Rule ${ruleId || 'G-1'})`,
  }
}

// ── G-2 — Diagnosis prerequisite ─────────────────────────────────────────────
// All decisions require diagnosis_confirmed == TRUE. Unknown -> NEEDS_INFORMATION
// (via G-1). Explicitly false -> NOT_APPLICABLE (no testing on unconfirmed dx).
export function diagnosisPrerequisite(patient, decision) {
  const req = requireFields(patient, ['diagnosis_confirmed'], { decision, ruleId: 'G-2' })
  if (!req.ok) return req
  if (patient.diagnosis_confirmed !== true) {
    return {
      ok: false,
      status: STATUS.NOT_APPLICABLE,
      rule_id: 'G-2',
      message: 'No molecular testing recommended on an unconfirmed diagnosis. (Rule G-2)',
    }
  }
  return { ok: true }
}

// ── G-3 — Tissue stewardship (core predicate; full orchestration in §5.2) ─────
// When >1 tissue-consuming decision is pending and tissue is limited/exhausted,
// a conflict exists. Returns the conflict descriptor or null.
export function tissueConflict(patient, tissueConsumingDecisionIds = []) {
  const scarce = patient.tissue_adequacy === 'limited' || patient.tissue_adequacy === 'exhausted'
  if (!scarce) return null
  if (tissueConsumingDecisionIds.length <= 1) return null
  return {
    rule_id: 'G-3',
    tissue_adequacy: patient.tissue_adequacy,
    competing_decisions: [...tissueConsumingDecisionIds],
    message:
      `Tissue is ${patient.tissue_adequacy}; ${tissueConsumingDecisionIds.join(', ')} ` +
      `each require tumor tissue. Prefer one comprehensive assay and ctDNA where validated.`,
  }
}

// ── G-4 — Batch, don't serialize (specimen buckets; consolidation in §5.1) ────
// The mapping of specimen type -> engine bucket. Consolidation groups all
// pending tests by these buckets into ONE order set (done in T5).
export const SPECIMEN_BUCKETS = SPECIMEN

// Sum turnaround across an order set -> a single combined estimate is the MAX
// (tests run in parallel), never the sum (that would model serial ordering,
// the named failure mode). Returns the longest turnaround, ignoring unknowns.
export function combinedTurnaround(turnaroundDaysList = []) {
  const known = turnaroundDaysList.filter((d) => typeof d === 'number' && !Number.isNaN(d))
  if (known.length === 0) return null
  return Math.max(...known)
}

// ── G-5 — Guideline disagreement is displayed, never resolved ────────────────
// Returns whether two positions differ. NEVER returns a merged/ranked verdict —
// callers must display both positions separately.
export function guidelinesDisagree(ascoPosition, nicePosition) {
  if (isUnknown(ascoPosition) || isUnknown(nicePosition)) return false
  return normalizePosition(ascoPosition) !== normalizePosition(nicePosition)
}

function normalizePosition(p) {
  // Collapse only exact synonyms; do not reconcile clinical meaning.
  return String(p).trim().toLowerCase()
}

// ── G-6 — Claim provenance ───────────────────────────────────────────────────
// Company claims and neutral guideline positions are distinct fields. A company
// predictive claim is never rendered as a guideline position. Classifier used by
// the UI to style the two differently and to refuse to merge them.
export const CLAIM_TYPE = { COMPANY: 'company', GUIDELINE: 'guideline', NEUTRAL: 'neutral' }

export function isCompanyClaim(claimType) {
  return claimType === CLAIM_TYPE.COMPANY
}

// ── G-7 — Timing feasibility ─────────────────────────────────────────────────
// If a target treatment-start date is known and (today + turnaround) is after
// it, flag that the result may land after the decision point. Unknown target or
// unknown turnaround -> no flag (never fabricate a date).
export function timingFeasibility(turnaroundDays, patient, today = new Date()) {
  const target = patient.treatment_start_target_date
  if (isUnknown(target)) return { flag: TIMING_FLAG.OK, reason: null }
  if (typeof turnaroundDays !== 'number' || Number.isNaN(turnaroundDays)) {
    return { flag: TIMING_FLAG.OK, reason: null }
  }
  const targetDate = new Date(target)
  if (Number.isNaN(targetDate.getTime())) return { flag: TIMING_FLAG.OK, reason: null }
  const arrival = new Date(today)
  arrival.setDate(arrival.getDate() + turnaroundDays)
  if (arrival.getTime() > targetDate.getTime()) {
    return {
      flag: TIMING_FLAG.LATE,
      reason:
        `Estimated result (${turnaroundDays}d) arrives after target treatment start ` +
        `${target}; result may not inform the decision. (Rule G-7)`,
      arrival_date: arrival.toISOString().slice(0, 10),
      target_date: target,
    }
  }
  return { flag: TIMING_FLAG.OK, reason: null, arrival_date: arrival.toISOString().slice(0, 10), target_date: target }
}

// ── G-8 — Re-test triggers ───────────────────────────────────────────────────
// A previously-resolved decision reopens on certain events. The fully-sourced
// case is the D5 per-progression reset: a new progression makes an old ESR1
// "tested" flag stale. `esr1_tested_this_progression` is per-progression, so a
// current progression with the flag false means the decision is (re)open.
export function esr1ReopensOnProgression(patient) {
  return (
    resolveProgressingOnEndocrineTherapy(patient) === true &&
    resolveEsr1TestedThisProgression(patient) === false
  )
}

// New specimen from a different site can reopen D3/D4 (spec G-8). We do not
// track per-specimen site history in this build, so this returns an advisory
// only when a somatic NGS date exists — the panel-expansion reference date is
// unsourced (§8 item 3), so the staleness verdict itself is DISABLED, not guessed.
export function ngsStalenessAdvisory(patient) {
  if (isUnknown(patient.somatic_ngs_date)) return null
  return {
    rule_id: 'G-8',
    advisory: true,
    disabled_verdict: true,
    message:
      'Prior somatic NGS on record. Automatic panel-staleness detection is disabled: ' +
      'the "materially expanded panel" reference date is not in the knowledge base (§8).',
  }
}

// ── G-9 — Additive posture ───────────────────────────────────────────────────
// Concordance surfaces pending decisions and unordered tests; it never instructs
// against a test already ordered, and never issues a treatment directive.
// Guard used in tests: a recommendation object must not carry a treatment
// directive, and must not negate a clinician's existing order.
export function isAdditiveOnly(rec) {
  if (!rec || typeof rec !== 'object') return true
  const forbidden = ['treatment_directive', 'do_not_order', 'prescribe', 'stop_test']
  return !forbidden.some((k) => k in rec)
}
