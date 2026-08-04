import { describe, it, expect } from 'vitest'
import { createPatient, normalizePatient, FIELD_BY_KEY, UNKNOWN } from '../data/patientModel.js'
import { visibleFieldKeys } from '../data/intakeVisibility.js'
import { evaluateDecision } from './evaluateDecision.js'
import { evaluateSession } from './evaluate.js'
import { DECISION_BY_ID } from './decisions/index.js'
import { STATUS, IMPLEMENTATION_STATUS } from './status.js'

const today = new Date('2026-08-04')

function d1Patient(overrides = {}) {
  return createPatient({
    diagnosis_confirmed: true,
    setting: 'early_operable',
    invasive: true,
    er_status: 'positive',
    pr_status: 'positive',
    her2_status: 'negative',
    treatment_naive: true,
    personal_history_prior_breast_ca: false,
    prior_neoadjuvant_therapy: false,
    prior_adjuvant_chemotherapy: false,
    node_status: 'negative',
    menopausal_status: 'post',
    chemotherapy_already_indicated: false,
    chemotherapy_feasibility: 'feasible',
    patient_declines_chemotherapy: false,
    ecog_performance_status: '1',
    significant_comorbidity: false,
    histologic_grade: '2',
    tumor_size_cm: 2,
    recurrence_assay_ordered: 'none',
    germline_testing_done: 'panel',
    ...overrides,
  })
}

function evalD(id, patient) {
  return evaluateDecision(DECISION_BY_ID[id], patient, today)
}

describe('CON-012 — explicit chemotherapy feasibility', () => {
  it('does not close D1 solely for grade 3 and tumor size greater than 5 cm', () => {
    const result = evalD('D1', d1Patient({ histologic_grade: '3', tumor_size_cm: 6 }))
    expect(result.decision_status).toBe(STATUS.PENDING)
    expect(result.utility.closed_by).toBeUndefined()
  })

  it('closes D1 when the clinician asserts chemotherapy is not feasible', () => {
    const result = evalD('D1', d1Patient({ chemotherapy_feasibility: 'not_feasible' }))
    expect(result.decision_status).toBe(STATUS.CLOSED_BY_UTILITY)
    expect(result.utility.closed_by).toBe('R0-e3')
  })

  it('continues D1 evaluation when chemotherapy is feasible', () => {
    expect(evalD('D1', d1Patient()).decision_status).toBe(STATUS.PENDING)
  })

  it('returns NEEDS_INFORMATION when chemotherapy feasibility is uncertain', () => {
    const result = evalD('D1', d1Patient({ chemotherapy_feasibility: 'uncertain' }))
    expect(result.decision_status).toBe(STATUS.NEEDS_INFORMATION)
    expect(result.missing_field).toBe('chemotherapy_feasibility')
  })

  it('normalizes a missing chemotherapy-feasibility field to unknown', () => {
    const legacy = d1Patient()
    delete legacy.chemotherapy_feasibility
    expect(normalizePatient(legacy).chemotherapy_feasibility).toBe(UNKNOWN)
    expect(evalD('D1', legacy).decision_status).toBe(STATUS.NEEDS_INFORMATION)
  })

  it('does not infer chemotherapy feasibility from significant comorbidity', () => {
    const result = evalD('D1', d1Patient({
      significant_comorbidity: true,
      chemotherapy_feasibility: 'unknown',
    }))
    expect(result.decision_status).toBe(STATUS.NEEDS_INFORMATION)
    expect(result.decision_status).not.toBe(STATUS.CLOSED_BY_UTILITY)
  })

  it('registers and reveals the clinician-facing field for early disease', () => {
    expect(FIELD_BY_KEY.chemotherapy_feasibility.options).toEqual(['feasible', 'not_feasible', 'uncertain'])
    const keys = visibleFieldKeys(createPatient({ diagnosis_confirmed: true, setting: 'early_operable' }))
    expect(keys.has('chemotherapy_feasibility')).toBe(true)
  })
})

describe('CON-012 — decision and implementation status semantics', () => {
  it('counts a matching D1 omission as confirmed', () => {
    const verdict = evaluateSession(d1Patient(), { today }).completeness_verdict
    expect(verdict.confirmed_pending).toBe(1)
    expect(verdict.confirmed_omissions).toBe(1)
  })

  it('maps a matching Tier-2 trigger to POTENTIALLY_PENDING and PARTIALLY_IMPLEMENTED', () => {
    const patient = createPatient({ diagnosis_confirmed: true, germline_testing_done: 'none' })
    const result = evalD('D2', patient)
    expect(result.decision_status).toBe(STATUS.POTENTIALLY_PENDING)
    expect(result.implementation_status).toBe(IMPLEMENTATION_STATUS.PARTIALLY_IMPLEMENTED)
    expect(result.omission_flag).toBe(false)
    expect(result.potential_omission_flag).toBe(true)
  })

  it('does not include a Tier-2 potential omission in confirmed totals', () => {
    const patient = createPatient({ diagnosis_confirmed: true, germline_testing_done: 'none' })
    const verdict = evaluateSession(patient, { today }).completeness_verdict
    expect(verdict.confirmed_omissions).toBe(0)
    expect(verdict.potential_omissions).toBe(1)
  })

  it('keeps Tier-2 detailed guidance unavailable and emits no assay recommendation', () => {
    const patient = createPatient({ diagnosis_confirmed: true, germline_testing_done: 'none' })
    const result = evalD('D2', patient)
    expect(result.tests).toEqual([])
    expect(result.tier2.guidance.eligibility.status).toBe(IMPLEMENTATION_STATUS.NOT_IMPLEMENTED)
    expect(result.tier2.guidance.assay_selection.status).toBe(IMPLEMENTATION_STATUS.NOT_IMPLEMENTED)
    expect(result.tier2.guidance.guideline_fit.status).toBe(IMPLEMENTATION_STATUS.NOT_IMPLEMENTED)
    expect(evaluateSession(patient, { today }).order_set).toEqual([])
  })

  it('uses NEEDS_INFORMATION for missing required clinical input', () => {
    const result = evalD('D1', createPatient())
    expect(result.decision_status).toBe(STATUS.NEEDS_INFORMATION)
    expect(result.missing_field).toBe('diagnosis_confirmed')
  })

  it('preserves INDETERMINATE for malformed input', () => {
    const result = evalD('D1', d1Patient({ chemotherapy_feasibility: 'impossible-token' }))
    expect(result.decision_status).toBe(STATUS.INDETERMINATE)
    expect(result.invalid_field).toBe('chemotherapy_feasibility')
  })

  it('uses OUTSIDE_SCOPE only for the explicitly unsupported D1 pathway', () => {
    const patient = createPatient({
      diagnosis_confirmed: true,
      setting: 'locally_advanced',
      er_status: 'positive',
      pr_status: 'positive',
      her2_status: 'negative',
    })
    expect(evalD('D1', patient).decision_status).toBe(STATUS.OUTSIDE_SCOPE)
    expect(evalD('D4', patient).decision_status).toBe(STATUS.NOT_APPLICABLE)
  })

  it('preserves existing supported D1 utility gates', () => {
    const cases = [
      { overrides: { node_status: '4_plus' }, closedBy: 'R0-c1' },
      { overrides: { chemotherapy_already_indicated: true }, closedBy: 'R0-c2' },
      { overrides: { menopausal_status: 'pre', node_status: '1_to_3' }, closedBy: 'R0-c3' },
      { overrides: { patient_declines_chemotherapy: true }, closedBy: 'R0-e1' },
      { overrides: { ecog_performance_status: '3' }, closedBy: 'R0-e2' },
    ]
    for (const testCase of cases) {
      const result = evalD('D1', d1Patient(testCase.overrides))
      expect(result.decision_status).toBe(STATUS.CLOSED_BY_UTILITY)
      expect(result.utility.closed_by).toBe(testCase.closedBy)
    }
  })
})
