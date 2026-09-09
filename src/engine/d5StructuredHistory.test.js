import { describe, expect, it } from 'vitest'
import {
  HISTORY_SOURCE,
  PROGRESSION_STATUS,
  TEST_ADEQUACY,
  TEST_LIFECYCLE,
  TEST_RESULT_STATUS,
} from '../data/clinicalHistory.js'
import { createPatient } from '../data/patientModel.js'
import { DECISION_BY_ID } from './decisions/index.js'
import * as d5 from './decisions/d5.js'
import { evaluateDecision } from './evaluateDecision.js'
import { evaluateSession } from './evaluate.js'
import { esr1ReopensOnProgression } from './globalRules.js'
import { STATUS } from './status.js'

function metastaticHrHer2Neg(overrides = {}) {
  return createPatient({
    diagnosis_confirmed: true,
    setting: 'metastatic',
    er_status: 'positive',
    pr_status: 'positive',
    her2_status: 'negative',
    ...overrides,
  })
}

function currentEndocrineProgression() {
  return {
    progression_events: [{
      progression_event_id: 'progression-current',
      event_date: '2026-04-01',
      endocrine_progression: true,
      status: PROGRESSION_STATUS.CURRENT,
    }],
    current_progression_event_id: 'progression-current',
  }
}

describe('CON-017 — D5 structured molecular-test authority', () => {
  it('PENDING when structured molecular_tests are empty even if legacy ESR1 is unknown', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: true,
      esr1_tested_this_progression: 'unknown',
      molecular_tests: [],
    })

    expect(patient.clinical_history_sources.molecular_tests).toBe(HISTORY_SOURCE.STRUCTURED)
    expect(d5.trigger(patient).status).toBe(STATUS.PENDING)
  })

  it('is not pending when current-progression ESR1 coverage has an available result', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: true,
      esr1_tested_this_progression: false,
      molecular_tests: [{
        molecular_test_id: 'esr1-current',
        test_id: 'somatic_ngs',
        progression_event_id: 'progression-current',
        result_date: '2026-04-08',
        lifecycle_status: TEST_LIFECYCLE.RESULTED,
        adequacy_status: TEST_ADEQUACY.ADEQUATE,
        result_status: TEST_RESULT_STATUS.AVAILABLE,
        coverage: { analytes: ['ESR1'] },
      }],
    })

    expect(patient.clinical_history_sources.molecular_tests).toBe(HISTORY_SOURCE.STRUCTURED)
    expect(d5.trigger(patient).status).toBe(STATUS.NOT_APPLICABLE)
  })

  it('stays pending when current-progression ESR1 is ORDERED only', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: true,
      esr1_tested_this_progression: false,
      molecular_tests: [{
        molecular_test_id: 'esr1-ordered',
        test_id: 'esr1',
        progression_event_id: 'progression-current',
        lifecycle_status: TEST_LIFECYCLE.ORDERED,
        adequacy_status: TEST_ADEQUACY.UNKNOWN,
        result_status: TEST_RESULT_STATUS.UNKNOWN,
      }],
    })

    expect(d5.trigger(patient).status).toBe(STATUS.PENDING)
  })

  it('stays untested this progression when ESR1 resulted only on a prior event', () => {
    const patient = metastaticHrHer2Neg({
      progressing_on_endocrine_therapy: true,
      esr1_tested_this_progression: true,
      progression_events: [
        {
          progression_event_id: 'progression-prior',
          event_date: '2025-01-10',
          endocrine_progression: true,
          status: PROGRESSION_STATUS.HISTORICAL,
        },
        {
          progression_event_id: 'progression-current',
          event_date: '2026-04-01',
          endocrine_progression: true,
          status: PROGRESSION_STATUS.CURRENT,
        },
      ],
      current_progression_event_id: 'progression-current',
      molecular_tests: [{
        molecular_test_id: 'esr1-prior',
        test_id: 'esr1',
        progression_event_id: 'progression-prior',
        result_date: '2025-01-20',
        lifecycle_status: TEST_LIFECYCLE.RESULTED,
        adequacy_status: TEST_ADEQUACY.ADEQUATE,
        result_status: TEST_RESULT_STATUS.AVAILABLE,
      }],
    })

    expect(d5.trigger(patient).status).toBe(STATUS.PENDING)
  })
})

describe('CON-017 — D5 structured progression authority', () => {
  it('PENDING when current structured event is endocrine progression even if legacy flag is unknown', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: 'unknown',
      molecular_tests: [],
    })

    expect(patient.clinical_history_sources.progression_events).toBe(HISTORY_SOURCE.STRUCTURED)
    expect(d5.trigger(patient).status).toBe(STATUS.PENDING)
  })

  it('treats authoritative empty progression_events as not progressing, not unknown', () => {
    const patient = metastaticHrHer2Neg({
      progressing_on_endocrine_therapy: 'unknown',
      progression_events: [],
      molecular_tests: [],
    })

    expect(patient.clinical_history_sources.progression_events).toBe(HISTORY_SOURCE.STRUCTURED)
    expect(d5.trigger(patient).status).toBe(STATUS.NOT_APPLICABLE)
  })

  it('is not progressing when the current structured event has endocrine_progression false', () => {
    const patient = metastaticHrHer2Neg({
      progressing_on_endocrine_therapy: 'unknown',
      progression_events: [{
        progression_event_id: 'progression-current',
        event_date: '2026-04-01',
        endocrine_progression: false,
        status: PROGRESSION_STATUS.CURRENT,
      }],
      current_progression_event_id: 'progression-current',
      molecular_tests: [],
    })

    expect(d5.trigger(patient).status).toBe(STATUS.NOT_APPLICABLE)
  })
})

describe('CON-017 — D5 evaluateDecision conflict and invalid history', () => {
  const today = new Date('2026-09-09')
  const evalD5 = (patient) => evaluateDecision(DECISION_BY_ID.D5, patient, today)

  it('is INDETERMINATE when empty structured progression conflicts with legacy true', () => {
    const patient = metastaticHrHer2Neg({
      progressing_on_endocrine_therapy: true,
      progression_events: [],
      molecular_tests: [],
    })
    const result = evalD5(patient)
    expect(result.decision_status).toBe(STATUS.INDETERMINATE)
    expect(result.invalid_field).toBe('progressing_on_endocrine_therapy')
  })

  it('is INDETERMINATE when legacy ESR1 true conflicts with empty structured tests', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: true,
      esr1_tested_this_progression: true,
      molecular_tests: [],
    })
    const result = evalD5(patient)
    expect(result.decision_status).toBe(STATUS.INDETERMINATE)
    expect(result.invalid_field).toBe('esr1_tested_this_progression')
  })

  it('is INDETERMINATE when structured molecular_tests are invalid', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: true,
      molecular_tests: null,
    })
    expect(patient.clinical_history_sources.molecular_tests).toBe(HISTORY_SOURCE.INVALID)
    const result = evalD5(patient)
    expect(result.decision_status).toBe(STATUS.INDETERMINATE)
    expect(result.invalid_field).toBe('molecular_tests')
  })

  it('is INDETERMINATE when legacy progressing cannot map to a current structured event', () => {
    const patient = metastaticHrHer2Neg({
      progressing_on_endocrine_therapy: true,
      progression_events: [{
        progression_event_id: 'progression-1',
        event_date: '2026-04-01',
        endocrine_progression: true,
        status: PROGRESSION_STATUS.HISTORICAL,
      }],
      molecular_tests: [],
    })
    const result = evalD5(patient)
    expect(result.decision_status).toBe(STATUS.INDETERMINATE)
    expect(result.invalid_field).toBe('progressing_on_endocrine_therapy')
  })
})

describe('CON-017 — G-8 uses the same resolved D5 signals', () => {
  it('reopens when structured current endocrine progression is untested even if legacy ESR1 is unknown', () => {
    const patient = metastaticHrHer2Neg({
      ...currentEndocrineProgression(),
      progressing_on_endocrine_therapy: 'unknown',
      esr1_tested_this_progression: 'unknown',
      molecular_tests: [],
    })
    expect(esr1ReopensOnProgression(patient)).toBe(true)
  })
})

describe('CON-017 — D1 session remains unchanged', () => {
  it('keeps the D1 worked example PENDING with an omission', () => {
    const session = evaluateSession(createPatient({
      patient_name: 'Example, A.',
      mrn: '0001',
      age: 58,
      diagnosis_confirmed: true,
      setting: 'early_operable',
      invasive: true,
      histologic_grade: '2',
      tumor_size_cm: 2.2,
      er_status: 'positive',
      pr_status: 'positive',
      her2_status: 'negative',
      node_status: 'negative',
      menopausal_status: 'post',
      treatment_naive: true,
      personal_history_prior_breast_ca: false,
      prior_neoadjuvant_therapy: false,
      prior_adjuvant_chemotherapy: false,
      chemotherapy_already_indicated: false,
      chemotherapy_feasibility: 'feasible',
      patient_declines_chemotherapy: false,
      ecog_performance_status: '1',
      recurrence_assay_ordered: 'none',
    }), { today: new Date('2026-07-24') })

    const d1 = session.decisions.find((decision) => decision.decision_id === 'D1')
    expect(d1.decision_status).toBe(STATUS.PENDING)
    expect(d1.omission_flag).toBe(true)
  })
})
