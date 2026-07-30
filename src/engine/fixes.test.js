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
describe('Fix 1 — unknown required trigger field returns INDETERMINATE, not NOT_APPLICABLE', () => {
  it('D2: age 34, TNBC, germline unknown => INDETERMINATE naming germline_testing_done', () => {
    const p = createPatient({
      age: 34, diagnosis_confirmed: true, setting: 'early_operable',
      er_status: 'negative', pr_status: 'negative', her2_status: 'negative',
      germline_testing_done: 'unknown',
    })
    const r = evalD('D2', p)
    expect(r.status).toBe(STATUS.INDETERMINATE)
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
    expect(r.status).toBe(STATUS.INDETERMINATE)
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

  it('every D1–D7 trigger: an unknown required field surfaces as INDETERMINATE when nothing excludes it', () => {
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
      expect(evalD(id, p).status, `${id} should be INDETERMINATE`).toBe(STATUS.INDETERMINATE)
    }
  })
})

// ── Fix 2: SETTING_NOT_COVERED for locally_advanced ──────────────────────────
describe('Fix 2 — locally_advanced setting is not covered (not silently NOT_APPLICABLE)', () => {
  const p = createPatient({
    diagnosis_confirmed: true, setting: 'locally_advanced',
    er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
    germline_testing_done: 'none',
  })
  it('every setting-routed decision (D1, D3–D7) returns SETTING_NOT_COVERED', () => {
    for (const id of ['D1', 'D3', 'D4', 'D5', 'D6', 'D7']) {
      const r = evalD(id, p)
      expect(r.status, id).toBe(STATUS.SETTING_NOT_COVERED)
      expect(r.setting_not_covered_reason).toMatch(/out of scope/i)
    }
  })
  it('D2 (setting-independent) still evaluates', () => {
    expect(evalD('D2', p).status).toBe(STATUS.PENDING)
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
      patient_declines_chemotherapy: false, ecog_performance_status: '1',
      histologic_grade: '2', tumor_size_cm: 2.0, recurrence_assay_ordered: 'none',
      germline_testing_done: 'none', surgery_planned: false,
    })
    const s = evaluateSession(p, { today })
    expect(s.completeness_verdict.fully_evaluated).toBe(true)
  })

  it('not fully evaluated, with blocking reasons, when a decision is INDETERMINATE', () => {
    // diagnosis confirmed, but receptors unknown => subtype indeterminate =>
    // several decisions INDETERMINATE.
    const p = createPatient({ diagnosis_confirmed: true, setting: 'metastatic' })
    const cv = evaluateSession(p, { today }).completeness_verdict
    expect(cv.fully_evaluated).toBe(false)
    expect(cv.indeterminate_count).toBeGreaterThan(0)
    expect(cv.blocking_reasons.length).toBeGreaterThan(0)
  })

  it('locally_advanced session reports setting-not-covered as a blocker, not a clean zero', () => {
    const p = createPatient({
      diagnosis_confirmed: true, setting: 'locally_advanced',
      er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
      germline_testing_done: 'none',
    })
    const cv = evaluateSession(p, { today }).completeness_verdict
    expect(cv.fully_evaluated).toBe(false)
    expect(cv.setting_not_covered_count).toBe(6)
    expect(cv.blocking_reasons.join(' ')).toMatch(/setting not covered/i)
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
    expect(r.status).toBe(STATUS.INDETERMINATE)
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
