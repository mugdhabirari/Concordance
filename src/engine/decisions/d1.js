// D1 — Adjuvant chemotherapy in early HR+/HER2−  ·  TIER 1 — BUILD FULLY
// Spec §4/D1.  "Endocrine therapy alone, or add chemotherapy?"
//
// The only fully-built decision (spec §1.1): trigger, R-0 utility gate,
// eligibility gates E1-1..E1-7, ASCO+NICE guideline fit, claim provenance, and
// timing. Every clinical fact is read from recurrence_assays_kb.json (sources
// S1..S6); nothing clinical is authored here. Fixed order is enforced by the
// evaluator (spec §9.2): G-2 → trigger → R-0 → eligibility → fit → timing.

import { recurrenceAssaysKb } from '../../data/kb.js'
import { deriveSubtype, isUnknown } from '../../data/patientModel.js'
import {
  cmpEq,
  cmpIn,
  cmpGt,
  cmpGte,
  triAnd,
  triOr,
  triNot,
  resolveTrigger,
  TRI_UNKNOWN,
} from '../triLogic.js'
import { timingFeasibility } from '../globalRules.js'
import { STATUS, ELIGIBILITY, TIER, SPECIMEN } from '../status.js'

const KB_RULES = recurrenceAssaysKb.guideline_rules
const ASCO = KB_RULES.asco_2022_S4
const NICE = KB_RULES.nice_dg58_S5

export const meta = {
  id: 'D1',
  rule_id: 'D1-TRIGGER',
  tier: TIER.ONE,
  setting_routed: true,
  outside_scope_settings: ['locally_advanced'],
  question: 'Endocrine therapy alone, or add chemotherapy?',
  title: 'Adjuvant chemotherapy in early HR+/HER2−',
  specimen_bucket: SPECIMEN.TUMOR_RNA,
  informing_test_ids: ['oncotype_dx', 'prosigna', 'mammaprint', 'endopredict', 'bci'],
  omission_signature: 'PENDING_D1 == TRUE AND recurrence_assay_ordered == none',
  kb_source_ids: ['S4', 'S5'],
}

// Which receptor field to name when subtype cannot be derived (never infer).
function firstUnknownReceptor(patient) {
  return ['er_status', 'her2_status', 'pr_status'].find((f) => isUnknown(patient[f])) || 'er_status'
}

// ── trigger() — spec §4/D1 ───────────────────────────────────────────────────
export function trigger(patient) {
  const subtype = deriveSubtype(patient)
  let subtypeMet
  let subtypeField = 'er_status'
  if (subtype === 'HR_POS_HER2_NEG') subtypeMet = true
  else if (subtype === 'INDETERMINATE') {
    subtypeMet = TRI_UNKNOWN
    subtypeField = firstUnknownReceptor(patient)
  } else subtypeMet = false

  // Every D1 trigger condition is an applicability gate: each, when definitively
  // false, means the adjuvant-chemo decision does not apply to this patient.
  const specs = [
    { kind: 'applicability', condition: 'setting == early_operable', field: 'setting', patient_value: patient.setting, met: cmpEq(patient.setting, 'early_operable') },
    { kind: 'applicability', condition: 'subtype == HR_POS_HER2_NEG', field: subtypeField, patient_value: subtype, met: subtypeMet },
    { kind: 'applicability', condition: 'invasive == TRUE', field: 'invasive', patient_value: patient.invasive, met: cmpEq(patient.invasive, true) },
    { kind: 'applicability', condition: 'treatment_naive == TRUE', field: 'treatment_naive', patient_value: patient.treatment_naive, met: cmpEq(patient.treatment_naive, true) },
    { kind: 'applicability', condition: 'personal_history_prior_breast_ca == FALSE', field: 'personal_history_prior_breast_ca', patient_value: patient.personal_history_prior_breast_ca, met: cmpEq(patient.personal_history_prior_breast_ca, false) },
    { kind: 'applicability', condition: 'prior_neoadjuvant_therapy == FALSE', field: 'prior_neoadjuvant_therapy', patient_value: patient.prior_neoadjuvant_therapy, met: cmpEq(patient.prior_neoadjuvant_therapy, false) },
    { kind: 'applicability', condition: 'prior_adjuvant_chemotherapy == FALSE', field: 'prior_adjuvant_chemotherapy', patient_value: patient.prior_adjuvant_chemotherapy, met: cmpEq(patient.prior_adjuvant_chemotherapy, false) },
  ]
  return resolveTrigger(specs)
}

// ── utilityGate() — R-0, spec §4/D1 (runs before eligibility) ────────────────
// DECISION_OPEN_D1 = NOT (chemo_certain OR chemo_excluded). Chemotherapy feasibility is
// asserted by the treating clinician and is never inferred from grade, size, ECOG, age,
// comorbidity, or any combination of patient characteristics. The existing ECOG gate is
// preserved by this refactor without expansion or reinterpretation.
export function utilityGate(patient) {
  const ecog = patient.ecog_performance_status
  const feasibility = patient.chemotherapy_feasibility
  const allowedFeasibility = ['feasible', 'not_feasible', 'uncertain']

  if (!isUnknown(feasibility) && !allowedFeasibility.includes(feasibility)) {
    return {
      open: null,
      status: STATUS.INDETERMINATE,
      rule_id: 'R-0',
      invalid_field: 'chemotherapy_feasibility',
      reason: 'Cannot interpret D1 utility: chemotherapy_feasibility is invalid.',
      checklist: [],
      disabled_rules: [],
    }
  }

  const conds = [
    { id: 'R0-c1', label: '4+ positive nodes — no assay evidence; chemotherapy decision not open (ASCO)', value: cmpEq(patient.node_status, '4_plus'), fields: ['node_status'] },
    { id: 'R0-c2', label: 'chemotherapy already indicated', value: cmpEq(patient.chemotherapy_already_indicated, true), fields: ['chemotherapy_already_indicated'] },
    { id: 'R0-c3', label: 'premenopausal with 1–3 nodes — chemo benefit regardless of score (RxPONDER; ASCO advises against testing)', value: triAnd(cmpEq(patient.menopausal_status, 'pre'), cmpEq(patient.node_status, '1_to_3')), fields: ['menopausal_status', 'node_status'] },
    { id: 'R0-e1', label: 'patient declines chemotherapy', value: cmpEq(patient.patient_declines_chemotherapy, true), fields: ['patient_declines_chemotherapy'] },
    { id: 'R0-e2', label: 'ECOG performance status ≥ 3', value: cmpGte(ecog, 3), fields: ['ecog_performance_status'] },
    { id: 'R0-e3', label: 'treating clinician determined chemotherapy is not feasible', value: cmpEq(feasibility, 'not_feasible'), fields: ['chemotherapy_feasibility'] },
  ]

  const disabled_rules = []

  const firstTrue = conds.find((c) => c.value === true)
  if (firstTrue) {
    return { open: false, status: STATUS.CLOSED_BY_UTILITY, rule_id: 'R-0', closed_by: firstTrue.id, reason: firstTrue.label, checklist: conds, disabled_rules }
  }
  const firstUnknown = conds.find((c) => c.value === TRI_UNKNOWN)
  if (firstUnknown) {
    const field = firstUnknown.fields.find((f) => isUnknown(patient[f])) || firstUnknown.fields[0]
    return { open: null, status: STATUS.NEEDS_INFORMATION, rule_id: 'R-0', missing_field: field, reason: `Cannot evaluate D1 utility: ${field} required. (Rule R-0)`, checklist: conds, disabled_rules }
  }
  if (feasibility === 'uncertain') {
    return {
      open: null,
      status: STATUS.NEEDS_INFORMATION,
      rule_id: 'R-0',
      missing_field: 'chemotherapy_feasibility',
      reason: 'Cannot evaluate D1 utility: chemotherapy feasibility remains uncertain. (Rule R-0)',
      checklist: conds,
      disabled_rules,
    }
  }
  return { open: true, status: null, rule_id: 'R-0', reason: 'Chemotherapy decision is open — a genomic score could change management.', checklist: conds, disabled_rules }
}

// ── eligibility() — E1-1..E1-7, spec §4/D1 (only meaningful if R-0 open) ──────
function gateInvasive(p) {
  return { rule_id: 'E1-1', requirement: 'invasive == true', patient_value: p.invasive, met: cmpEq(p.invasive, true), on_fail: 'DCIS uses the separate DCIS assay, not this category.' }
}
function gateHrHer2(p) {
  const hrPos = triOr(cmpEq(p.er_status, 'positive'), cmpEq(p.pr_status, 'positive'))
  const her2ok = cmpIn(p.her2_status, ['negative', 'low', 'ultralow'])
  return { rule_id: 'E1-2', requirement: '(ER+ or PR+) and HER2 in (negative, low, ultralow)', patient_value: `ER ${p.er_status} / PR ${p.pr_status}, HER2 ${p.her2_status}`, met: triAnd(hrPos, her2ok), on_fail: 'Not indicated — HR+/HER2− only (ASCO hard stop).' }
}
function gateNodeNot4(p) {
  return { rule_id: 'E1-3', requirement: 'node_status != 4_plus', patient_value: p.node_status, met: triNot(cmpEq(p.node_status, '4_plus')), on_fail: 'No evidence with 4+ nodes (ASCO hard stop).' }
}
function gateProsignaPost(p) {
  return { rule_id: 'E1-4', requirement: 'menopausal_status == post (Prosigna)', patient_value: p.menopausal_status, met: cmpEq(p.menopausal_status, 'post'), on_fail: 'Prosigna not eligible — postmenopausal only.' }
}
function gateMammaprintLabel(p) {
  return { rule_id: 'E1-5', requirement: 'node in (negative, micrometastasis) and tumor_size_cm <= 5.0 (MammaPrint FDA label)', patient_value: `node ${p.node_status}, size ${p.tumor_size_cm}cm`, met: triAnd(cmpIn(p.node_status, ['negative', 'micrometastasis']), triNot(cmpGt(p.tumor_size_cm, 5.0))), on_fail: 'Off-label in US; CE mark extends to 1–3 nodes.' }
}
function gateOncotypeBenefit(p) {
  return { rule_id: 'E1-6', requirement: 'tumor_size_cm > 1.0 OR grade in (2,3) OR node == micrometastasis (Oncotype)', patient_value: `size ${p.tumor_size_cm}cm, grade ${p.histologic_grade}, node ${p.node_status}`, met: triOr(cmpGt(p.tumor_size_cm, 1.0), cmpIn(p.histologic_grade, ['2', '3']), cmpEq(p.node_status, 'micrometastasis')), on_fail: '≤1cm / grade 1 / node-negative — low absolute benefit.' }
}
function gateBciInverse(p) {
  return { rule_id: 'E1-7', requirement: 'completed_5yr_endocrine == true (BCI inverse gate)', patient_value: p.completed_5yr_endocrine, met: cmpEq(p.completed_5yr_endocrine, true), on_fail: 'BCI answers the extended-endocrine decision, not this one.' }
}

const TEST_GATES = {
  oncotype_dx: [gateInvasive, gateHrHer2, gateNodeNot4, gateOncotypeBenefit],
  prosigna: [gateInvasive, gateHrHer2, gateNodeNot4, gateProsignaPost],
  mammaprint: [gateInvasive, gateHrHer2, gateNodeNot4, gateMammaprintLabel],
  endopredict: [gateInvasive, gateHrHer2, gateNodeNot4],
  bci: [gateBciInverse],
}

function evalTestEligibility(testId, patient) {
  const checklist = TEST_GATES[testId].map((g) => g(patient))
  const firstFalse = checklist.find((c) => c.met === false)
  if (firstFalse) {
    return { test_id: testId, eligibility: ELIGIBILITY.NOT_ELIGIBLE, failed_gate: firstFalse.rule_id, reason: firstFalse.on_fail, gate_checklist: checklist }
  }
  const firstUnknown = checklist.find((c) => c.met === TRI_UNKNOWN)
  if (firstUnknown) {
    return { test_id: testId, eligibility: ELIGIBILITY.INDETERMINATE, failed_gate: null, reason: `Eligibility indeterminate — ${firstUnknown.requirement} not answered.`, gate_checklist: checklist }
  }
  return { test_id: testId, eligibility: ELIGIBILITY.ELIGIBLE, failed_gate: null, reason: null, gate_checklist: checklist }
}

export function eligibility(patient) {
  return meta.informing_test_ids.map((id) => evalTestEligibility(id, patient))
}

// ── fit() — ASCO 2022 (S4) + NICE DG58/HTG719 (S5), spec §4/D1 ────────────────
// Read straight from the KB's guideline_rules. Positions are kept separate and
// never merged (G-5). 'indeterminate' when a keying field is unknown (G-1);
// 'not_addressed' where the source states no position for the combination.
const COMPARABLE = ['recommended', 'not_recommended', 'inconclusive', 'option_if_intermediate_risk']

// The KB's guideline_rules key each assay by short name; our test ids differ
// only for Oncotype ('oncotype_dx' -> 'oncotype').
const KB_KEY = { oncotype_dx: 'oncotype', prosigna: 'prosigna', mammaprint: 'mammaprint', endopredict: 'endopredict', bci: 'bci' }

function ascoFit(testId, patient) {
  const { menopausal_status: meno, node_status: node } = patient
  if (isUnknown(meno) || isUnknown(node)) return 'indeterminate'
  if (node === '4_plus') return 'not_applicable' // blocked at E1-3
  const key = KB_KEY[testId]
  const menoKey = meno === 'post' ? 'postmenopausal_or_over50' : 'premenopausal_or_50_or_under'
  const nodeKey = node === '1_to_3' ? 'nodes_1_to_3' : 'node_negative' // negative + micromet group here
  const bucket = ASCO[menoKey][nodeKey]
  if (bucket.all) return bucket.all // premenopausal 1–3 nodes: all not_recommended
  return bucket[key] || 'not_addressed'
}

function niceFit(testId, patient) {
  const { menopausal_status: meno, node_status: node } = patient
  const key = KB_KEY[testId]
  if (isUnknown(node)) return 'indeterminate'
  if (node === '4_plus') return 'not_applicable'
  if (node === 'negative' || node === 'micrometastasis') {
    return NICE.node_negative[key] || 'not_addressed'
  }
  // nodes_1_to_3
  if (testId === 'mammaprint') return NICE.nodes_1_to_3.mammaprint
  if (testId === 'prosigna') return NICE.nodes_1_to_3.prosigna
  if (testId === 'oncotype_dx' || testId === 'endopredict') {
    if (isUnknown(meno)) return 'indeterminate'
    if (meno === 'pre') return NICE.nodes_1_to_3.premenopausal_oncotype_endopredict_prosigna
    return 'not_addressed' // postmenopausal node-positive: NICE guidance under update (spec)
  }
  return 'not_addressed'
}

export function fit(patient) {
  return meta.informing_test_ids.map((testId) => {
    const asco_fit = ascoFit(testId, patient)
    const nice_fit = niceFit(testId, patient)
    const guidelines_disagree = COMPARABLE.includes(asco_fit) && COMPARABLE.includes(nice_fit) && asco_fit !== nice_fit
    return { test_id: testId, asco_fit, nice_fit, guidelines_disagree, kb_source_ids: ['S4', 'S5'] }
  })
}

// ── claims() — provenance, spec §4/D1 & G-6 ──────────────────────────────────
// Straight from each KB test's prognostic_predictive block. Company claims and
// neutral/guideline positions are surfaced as distinct fields (never merged).
export function claims() {
  return meta.informing_test_ids.map((testId) => {
    const rec = recurrenceAssaysKb.tests.find((t) => t.id === testId)
    const pp = rec?.prognostic_predictive || {}
    return {
      test_id: testId,
      company_claim: pp.claim || null,
      neutral_view: pp.neutral_view || null,
      has_company_predictive_gap: Boolean(pp.neutral_view),
      source: pp.source || null,
    }
  })
}

// ── timing() — turnaround from KB + G-7, spec §4/D1 ──────────────────────────
// Numeric turnaround is derived directly from the KB's stated value; where the
// KB does not specify one, it stays null and no timing claim is made.
const TURNAROUND_DAYS = {
  oncotype_dx: { days: 14, kb_value: '~2 weeks', source: 'S2' },
  mammaprint: { days: 6, kb_value: '~6 business days', source: 'S3' },
  prosigna: { days: null, kb_value: 'not specified on fetched page', source: null },
  endopredict: { days: null, kb_value: 'not specified', source: null },
  bci: { days: null, kb_value: 'not specified', source: null },
}

export function timing(patient, today = new Date()) {
  return meta.informing_test_ids.map((testId) => {
    const t = TURNAROUND_DAYS[testId]
    const feas = timingFeasibility(t.days, patient, today)
    return {
      test_id: testId,
      turnaround_days: t.days,
      turnaround_kb_value: t.kb_value,
      timing_flag: feas.flag,
      timing_reason: feas.reason,
      source: t.source,
    }
  })
}

// Omission signature (spec §4/D1). Only meaningful once the decision is pending.
export function omission(patient) {
  return patient.recurrence_assay_ordered === 'none'
}
