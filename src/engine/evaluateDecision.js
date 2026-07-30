// Per-decision evaluator — the fixed pipeline of spec §9.2:
//   G-2 → trigger → R-0 (utility) → eligibility → fit → timing
// R-0 NEVER runs after eligibility. Produces the per-decision output object of
// spec §6. Pure: (decision module, patient, today) → object.

import { diagnosisPrerequisite } from './globalRules.js'
import { STATUS, TIER, URGENCY, UNCOVERED_SETTINGS } from './status.js'
import { recurrenceAssaysKb } from '../data/kb.js'

// Human-facing specimen label per D1 test (from KB method.specimen).
function d1SpecimenRequired(testId) {
  const rec = recurrenceAssaysKb.tests.find((t) => t.id === testId)
  return rec?.method?.specimen || 'tumor tissue'
}

// Assemble D1's per-test rows by joining eligibility + fit + claims + timing.
function buildD1Tests(mod, patient, today) {
  const elig = mod.eligibility(patient)
  const fits = mod.fit(patient)
  const claims = mod.claims()
  const timings = mod.timing(patient, today)
  const byId = (arr, id) => arr.find((x) => x.test_id === id)
  return mod.meta.informing_test_ids.map((id) => {
    const e = byId(elig, id)
    const f = byId(fits, id)
    const c = byId(claims, id)
    const t = byId(timings, id)
    return {
      test_id: id,
      role: 'informs D1 (recurrence-risk score)',
      eligibility: e.eligibility,
      failed_gate: e.failed_gate,
      eligibility_reason: e.reason,
      gate_checklist: e.gate_checklist,
      asco_fit: f.asco_fit,
      nice_fit: f.nice_fit,
      guidelines_disagree: f.guidelines_disagree,
      claim: {
        company_claim: c.company_claim,
        neutral_view: c.neutral_view,
        has_company_predictive_gap: c.has_company_predictive_gap,
        source: c.source,
      },
      specimen_required: d1SpecimenRequired(id),
      turnaround_days: t.turnaround_days,
      turnaround_kb_value: t.turnaround_kb_value,
      timing_flag: t.timing_flag,
      timing_reason: t.timing_reason,
      kb_source_ids: [...(mod.meta.kb_source_ids || []), ...(t.source ? [t.source] : [])],
    }
  })
}

// Attach the Tier-2 sourced helpers a decision exposes (modality, urgency, etc.).
function buildTier2Extras(mod, patient) {
  const extras = {
    note: mod.meta.tier2_note || null,
    specimen_bucket: mod.meta.specimen_bucket,
    specimen_constraint: mod.meta.specimen_constraint || mod.specimen_constraint || null,
    disabled_criteria: mod.meta.disabled_criteria || null,
    interchangeability_warning: mod.meta.interchangeability_warning || null,
  }
  if (typeof mod.modality === 'function') extras.modality = mod.modality(patient)
  if (typeof mod.perProgressionReset === 'function') extras.per_progression_reset = mod.perProgressionReset(patient)
  if (typeof mod.consolidation === 'function') extras.consolidation = mod.consolidation()
  if (typeof mod.surgeryUrgency === 'function') extras.surgery_urgency = mod.surgeryUrgency(patient)
  return extras
}

// Base skeleton shared by every return path (spec §6).
function base(mod, extra = {}) {
  return {
    decision_id: mod.meta.id,
    decision_question: mod.meta.question,
    decision_title: mod.meta.title,
    tier: mod.meta.tier,
    specimen_bucket: mod.meta.specimen_bucket,
    status: STATUS.NOT_APPLICABLE,
    utility: null,
    trigger_trace: [],
    tests: [],
    tier2: null,
    omission_flag: false,
    urgency: URGENCY.ROUTINE,
    missing_field: null,
    disabled_rules: null,
    kb_source_ids: mod.meta.kb_source_ids || [],
    ...extra,
  }
}

export function evaluateDecision(mod, patient, today = new Date()) {
  // ── G-2 (diagnosis prerequisite) ──────────────────────────────────────────
  const g2 = diagnosisPrerequisite(patient, mod.meta.id)
  if (!g2.ok) {
    return base(mod, {
      status: g2.status,
      missing_field: g2.status === STATUS.INDETERMINATE ? g2.field : null,
      g2_reason: g2.message,
    })
  }

  // ── Setting scope (spec §8 item 7) ────────────────────────────────────────
  // A setting-routed decision in an out-of-scope setting (locally advanced /
  // neoadjuvant) is not merely "not applicable" — the pathway itself is not
  // covered by this build. Surface that distinctly so results never read as a
  // confident "nothing applies".
  if (mod.meta.setting_routed && UNCOVERED_SETTINGS.includes(patient.setting)) {
    return base(mod, {
      status: STATUS.SETTING_NOT_COVERED,
      setting_not_covered_reason:
        `Not covered — the ${patient.setting.replace('_', ' ')} / neoadjuvant pathway is out of scope for v2.0 (spec §8 item 7).`,
    })
  }

  // ── trigger ───────────────────────────────────────────────────────────────
  const trig = mod.trigger(patient)
  const withTrace = { trigger_trace: trig.trigger_trace }
  if (trig.status !== STATUS.PENDING) {
    return base(mod, { ...withTrace, status: trig.status, missing_field: trig.missing_field })
  }

  // ── Tier 2: trigger-only. Pending == a caught omission (spec §1.1) ─────────
  if (mod.meta.tier === TIER.TWO) {
    const tier2 = buildTier2Extras(mod, patient)
    const urgency = tier2.surgery_urgency?.urgency || URGENCY.ROUTINE
    return base(mod, {
      ...withTrace,
      status: STATUS.PENDING,
      tier2,
      omission_flag: true, // trigger already encodes "not on record"
      urgency,
    })
  }

  // ── Tier 1 (D1): R-0 → eligibility → fit → timing ──────────────────────────
  const util = mod.utilityGate(patient)
  if (util.status === STATUS.INDETERMINATE) {
    return base(mod, {
      ...withTrace,
      status: STATUS.INDETERMINATE,
      utility: { open: null, rule_id: util.rule_id, reason: util.reason, checklist: util.checklist },
      missing_field: util.missing_field,
      disabled_rules: util.disabled_rules,
    })
  }
  if (util.status === STATUS.CLOSED_BY_UTILITY) {
    return base(mod, {
      ...withTrace,
      status: STATUS.CLOSED_BY_UTILITY,
      utility: { open: false, rule_id: util.rule_id, reason: util.reason, closed_by: util.closed_by, checklist: util.checklist },
      disabled_rules: util.disabled_rules,
    })
  }

  // R-0 open → build the tests.
  const tests = buildD1Tests(mod, patient, today)
  const ordered = patient.recurrence_assay_ordered
  const orderedReal = ordered && ordered !== 'none' && ordered !== 'unknown'
  const status = orderedReal ? STATUS.RESOLVED : STATUS.PENDING
  const omission_flag = status === STATUS.PENDING && mod.omission(patient)

  return base(mod, {
    ...withTrace,
    status,
    utility: { open: true, rule_id: util.rule_id, reason: util.reason, checklist: util.checklist },
    disabled_rules: util.disabled_rules,
    tests,
    resolved_by: orderedReal ? ordered : null,
    order_status_known: ordered !== 'unknown',
    omission_flag,
  })
}
