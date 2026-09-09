// Demo fixture for the D1 worked example (Example A).
// Mirrors src/engine/evaluate.test.js workedExampleD1. Not a clinical rule.

import { createPatient } from './patientModel.js'

export function createD1ExamplePatient() {
  return createPatient({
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
  })
}
