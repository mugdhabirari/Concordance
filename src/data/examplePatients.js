// Invented patients for trying the app. Not clinical rules and not real people.
// Dates are set relative to today so each example keeps showing the same answer.

import { createPatient } from './patientModel.js'

function monthsAgo(months, today) {
  const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - months, 1))
  return date.toISOString().slice(0, 10)
}

const hormonePositive = { diagnosis_confirmed: true, er_status: 'positive', pr_status: 'positive', her2_status: 'negative' }

export const EXAMPLE_PATIENTS = [
  {
    id: 'after-surgery',
    label: 'After surgery, 2 positive nodes',
    build: () => ({
      ...hormonePositive,
      patient_name: 'Example A', mrn: '0001', age: 58, menopausal_status: 'post',
      family_history_breast_ovarian: 'significant', invasive: true, node_status: '1_to_3',
      setting: 'early_operable', surgery_done: true, completed_5yr_endocrine: false,
      chemotherapy_decision: 'open', test_recurrence: 'not_done', test_brca: 'not_done',
    }),
  },
  {
    id: 'before-menopause',
    label: 'Before menopause, 2 positive nodes',
    build: () => ({
      ...hormonePositive,
      patient_name: 'Example B', mrn: '0002', age: 44, menopausal_status: 'pre',
      family_history_breast_ovarian: 'none', invasive: true, node_status: '1_to_3',
      setting: 'early_operable', surgery_done: true, completed_5yr_endocrine: false,
      chemotherapy_decision: 'open', test_recurrence: 'not_done', test_brca: 'ordered',
    }),
  },
  {
    id: 'on-first-treatment',
    label: 'Metastatic, stable on first treatment',
    build: (today) => ({
      ...hormonePositive,
      patient_name: 'Example C', mrn: '0003', age: 62, menopausal_status: 'post',
      setting: 'metastatic', metastatic_treatment_status: 'on_first_treatment',
      on_ai_and_cdk46: true, first_treatment_start_date: monthsAgo(14, today),
      test_esr1: 'no_mutation', esr1_test_date: monthsAgo(14, today),
      test_brca: 'on_file', test_panel: 'on_file',
    }),
  },
  {
    id: 'triple-negative-return',
    label: 'Triple-negative, has come back',
    build: () => ({
      patient_name: 'Example D', mrn: '0004', age: 49, menopausal_status: 'pre',
      diagnosis_confirmed: true, er_status: 'negative', pr_status: 'negative', her2_status: 'negative',
      setting: 'metastatic', metastatic_treatment_status: 'not_started',
      test_receptors_new_tumour: 'not_done', test_brca: 'on_file', test_pdl1: 'not_done', test_panel: 'not_done',
    }),
  },
  {
    id: 'her2-unfinished',
    label: 'Metastatic, HER2 test unfinished',
    build: () => ({
      patient_name: 'Example E', mrn: '0005', age: 71, menopausal_status: 'post',
      diagnosis_confirmed: true, er_status: 'positive', pr_status: 'negative',
      her2_ihc_score: '2+', her2_ish_result: 'not_done',
      setting: 'metastatic', metastatic_treatment_status: 'not_started',
      test_receptors_new_tumour: 'on_file', test_panel: 'not_done',
    }),
  },
]

export function createExamplePatient(id, today = new Date()) {
  const example = EXAMPLE_PATIENTS.find((item) => item.id === id) || EXAMPLE_PATIENTS[0]
  return createPatient(example.build(today))
}
