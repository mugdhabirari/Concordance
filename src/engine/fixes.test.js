// Regression tests for the three post-build fixes.
import { describe, it, expect } from 'vitest'
import { createPatient } from '../data/patientModel.js'
import { DECISIONS, DECISION_BY_ID } from './decisions/index.js'
import { evaluateDecision } from './evaluateDecision.js'
import { evaluateSession } from './evaluate.js'
import { STATUS } from './status.js'
import { resolveTrigger } from './triLogic.js'

const today = new Date('2026-07-30')
const evalD = (id, p) => evaluateDecision(DECISION_BY_ID[id], p, today)

// ── Fix 1: G-1 in triggers — unknown required field => INDETERMINATE ─────────
describe('Fix 1 — unknown required trigger field returns NEEDS_INFORMATION, not NOT_APPLICABLE', () => {
  it('D2: age 34, TNBC, germline unknown => NEEDS_INFORMATION naming germline_testing_done', () => {
    const p = createPatient({
      age: 34, diagnosis_confirmed: true, setting: 'early_operable',
      er_status: 'negative', pr_status: 'negative', her2_status: 'negative',
      germline_testing_done: 'unknown',
    })
    const r = evalD('D2', p)
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('germline_testing_done')
  })

  it('a false STATE condition must NOT mask an unknown APPLICABILITY field', () => {
    // D5: metastatic HR+, esr1_tested==true (state false) but progressing unknown.
    // Old precedence returned NOT_APPLICABLE; G-1 requires INDETERMINATE.
    const p = createPatient({
      diagnosis_confirmed: true, setting: 'metastatic',
      er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
      progressing_on_endocrine_therapy: 'unknown',
      esr1_tested_this_progression: true,
    })
    const r = evalD('D5', p)
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('progressing_on_endocrine_therapy')
  })

  it('an applicability-FALSE still yields NOT_APPLICABLE (routing preserved)', () => {
    // D5 for a TNBC patient (subtype mismatch) is genuinely not applicable,
    // even with esr1 unknown.
    const p = createPatient({
      diagnosis_confirmed: true, setting: 'metastatic',
      er_status: 'negative', pr_status: 'negative', her2_status: 'negative',
      progressing_on_endocrine_therapy: true, esr1_tested_this_progression: 'unknown',
    })
    expect(evalD('D5', p).status).toBe(STATUS.NOT_APPLICABLE)
  })

  it('every D1–D7 trigger: an unknown required field surfaces as NEEDS_INFORMATION when nothing excludes it', () => {
    // Build a patient that is on-path for each decision but leaves one required
    // state field unknown; assert none silently drop to NOT_APPLICABLE.
    const cases = {
      D1: createPatient({ diagnosis_confirmed: true, setting: 'early_operable', invasive: true, er_status: 'positive', pr_status: 'positive', her2_status: 'negative', treatment_naive: 'unknown', personal_history_prior_breast_ca: false, prior_neoadjuvant_therapy: false, prior_adjuvant_chemotherapy: false }),
      D3: createPatient({ diagnosis_confirmed: true, setting: 'metastatic', her2_status: 'negative', her2_reassessed_for_low: 'unknown' }),
      D4: createPatient({ diagnosis_confirmed: true, setting: 'metastatic', er_status: 'positive', her2_status: 'negative', somatic_ngs_done: 'unknown' }),
      D6: createPatient({ diagnosis_confirmed: true, setting: 'metastatic', er_status: 'negative', pr_status: 'negative', her2_status: 'negative', pdl1_done: 'unknown' }),
      D7: createPatient({ diagnosis_confirmed: true, setting: 'metastatic', current_line_of_therapy: 3, somatic_ngs_done: 'unknown' }),
    }
    for (const [id, p] of Object.entries(cases)) {
      expect(evalD(id, p).status, `${id} should need information`).toBe(STATUS.NEEDS_INFORMATION)
    }
  })
})

// ── Fix 2 / CON-012: explicit OUTSIDE_SCOPE semantics ────────────────────────
describe('Fix 2 — OUTSIDE_SCOPE remains distinct from NOT_APPLICABLE', () => {
  const p = createPatient({
    diagnosis_confirmed: true, setting: 'locally_advanced',
    er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
    germline_testing_done: 'none',
  })
  it('D1 returns OUTSIDE_SCOPE for its explicitly unsupported pathway', () => {
    const r = evalD('D1', p)
    expect(r.status).toBe(STATUS.OUTSIDE_SCOPE)
    expect(r.outside_scope_reason).toMatch(/outside/i)
  })
  it('metastatic-only D3–D7 remain NOT_APPLICABLE', () => {
    for (const id of ['D3', 'D4', 'D5', 'D6', 'D7']) {
      expect(evalD(id, p).status, id).toBe(STATUS.NOT_APPLICABLE)
    }
  })
  it('D2 (setting-independent) still evaluates', () => {
    expect(evalD('D2', p).status).toBe(STATUS.POTENTIALLY_PENDING)
  })
})

// ── Fix 3: verdict distinguishes evaluated-nothing-pending vs could-not-evaluate
describe('Fix 3 — completeness verdict distinguishes zero from unknown', () => {
  it('fully evaluated when nothing blocks', () => {
    const p = createPatient({
      diagnosis_confirmed: true, setting: 'early_operable', invasive: true,
      er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
      node_status: 'negative', menopausal_status: 'post', treatment_naive: true,
      personal_history_prior_breast_ca: false, prior_neoadjuvant_therapy: false,
      prior_adjuvant_chemotherapy: false, chemotherapy_already_indicated: false,
      chemotherapy_feasibility: 'feasible',
      patient_declines_chemotherapy: false, ecog_performance_status: '1',
      histologic_grade: '2', tumor_size_cm: 2.0, recurrence_assay_ordered: 'none',
      germline_testing_done: 'none', surgery_planned: false,
    })
    const s = evaluateSession(p, { today })
    expect(s.completeness_verdict.fully_evaluated).toBe(true)
  })

  it('not fully evaluated, with blocking reasons, when a decision needs information', () => {
    // diagnosis confirmed, but receptors unknown => subtype indeterminate =>
    // several decisions INDETERMINATE.
    const p = createPatient({ diagnosis_confirmed: true, setting: 'metastatic' })
    const cv = evaluateSession(p, { today }).completeness_verdict
    expect(cv.fully_evaluated).toBe(false)
    expect(cv.needs_information).toBeGreaterThan(0)
    expect(cv.blocking_reasons.length).toBeGreaterThan(0)
  })

  it('locally_advanced session reports D1 outside scope as a blocker', () => {
    const p = createPatient({
      diagnosis_confirmed: true, setting: 'locally_advanced',
      er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
      germline_testing_done: 'none',
    })
    const cv = evaluateSession(p, { today }).completeness_verdict
    expect(cv.fully_evaluated).toBe(false)
    expect(cv.outside_scope).toBe(1)
    expect(cv.blocking_reasons.join(' ')).toMatch(/outside current scope/i)
  })
})

// ── The precedence itself, unit level ────────────────────────────────────────
describe('resolveTrigger precedence (applicability-false > unknown > state-false)', () => {
  it('applicability false wins over unknown', () => {
    const r = resolveTrigger([
      { kind: 'applicability', field: 'a', patient_value: 'x', met: false },
      { kind: 'state', field: 'b', patient_value: 'unknown', met: 'unknown' },
    ])
    expect(r.status).toBe(STATUS.NOT_APPLICABLE)
  })
  it('unknown wins over state-false', () => {
    const r = resolveTrigger([
      { kind: 'applicability', field: 'a', patient_value: true, met: true },
      { kind: 'state', field: 'b', patient_value: false, met: false },
      { kind: 'applicability', field: 'c', patient_value: 'unknown', met: 'unknown' },
    ])
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('c')
  })
  it('state-false yields NOT_APPLICABLE when nothing unknown', () => {
    const r = resolveTrigger([
      { kind: 'applicability', field: 'a', patient_value: true, met: true },
      { kind: 'state', field: 'b', patient_value: 'panel', met: false },
    ])
    expect(r.status).toBe(STATUS.NOT_APPLICABLE)
  })
})
