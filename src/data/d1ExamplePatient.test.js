import { describe, expect, it } from 'vitest'
import { UNKNOWN } from './patientModel.js'
import { createD1ExamplePatient } from './d1ExamplePatient.js'
import { loadPatient, savePatient } from './sessionPersist.js'

function memoryStorage() {
  const data = {}
  return {
    data,
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
    },
    setItem(key, value) {
      data[key] = String(value)
    },
    removeItem(key) {
      delete data[key]
    },
  }
}

describe('CON-019 — D1 example patient fixture', () => {
  it('returns the worked-example D1 patient (Example A / MRN 0001)', () => {
    const patient = createD1ExamplePatient()

    expect(patient.patient_name).toBe('Example, A.')
    expect(patient.mrn).toBe('0001')
    expect(patient.age).toBe(58)
    expect(patient.diagnosis_confirmed).toBe(true)
    expect(patient.setting).toBe('early_operable')
    expect(patient.invasive).toBe(true)
    expect(patient.histologic_grade).toBe('2')
    expect(patient.tumor_size_cm).toBe(2.2)
    expect(patient.er_status).toBe('positive')
    expect(patient.pr_status).toBe('positive')
    expect(patient.her2_status).toBe('negative')
    expect(patient.node_status).toBe('negative')
    expect(patient.menopausal_status).toBe('post')
    expect(patient.treatment_naive).toBe(true)
    expect(patient.personal_history_prior_breast_ca).toBe(false)
    expect(patient.prior_neoadjuvant_therapy).toBe(false)
    expect(patient.prior_adjuvant_chemotherapy).toBe(false)
    expect(patient.chemotherapy_already_indicated).toBe(false)
    expect(patient.chemotherapy_feasibility).toBe('feasible')
    expect(patient.patient_declines_chemotherapy).toBe(false)
    expect(patient.ecog_performance_status).toBe('1')
    expect(patient.recurrence_assay_ordered).toBe('none')
  })

  it('does not invent unspecified clinical fields', () => {
    const patient = createD1ExamplePatient()

    expect(patient.progressing_on_endocrine_therapy).toBe(UNKNOWN)
    expect(patient.esr1_tested_this_progression).toBe(UNKNOWN)
    expect(patient.somatic_ngs_done).toBe(UNKNOWN)
    expect(patient.pdl1_done).toBe(UNKNOWN)
    expect(patient.her2_reassessed_for_low).toBe(UNKNOWN)
  })

  it('round-trips through savePatient without evaluating', () => {
    const storage = memoryStorage()
    const patient = createD1ExamplePatient()

    savePatient(patient, storage)
    const loaded = loadPatient(storage)

    expect(loaded).toEqual(expect.objectContaining({
      patient_name: 'Example, A.',
      mrn: '0001',
      age: 58,
      setting: 'early_operable',
      histologic_grade: '2',
      tumor_size_cm: 2.2,
      recurrence_assay_ordered: 'none',
      chemotherapy_feasibility: 'feasible',
    }))
    expect(loaded).not.toHaveProperty('completeness_verdict')
    expect(loaded).not.toHaveProperty('decisions')
    expect(loaded).not.toHaveProperty('order_set')
  })
})
