import { describe, it, expect } from 'vitest'
import { createPatient, FIELD_CATALOG, isUnknown } from './patientModel.js'
import { visibleFieldKeys, visibleGroups } from './intakeVisibility.js'

const confirmed = { cancer: 'breast', diagnosis_confirmed: true, er_status: 'positive', pr_status: 'positive', her2_status: 'negative' }
const shown = (fields) => visibleFieldKeys(createPatient(fields))

describe('intake form', () => {
  it('starts with every clinical answer unknown', () => {
    const patient = createPatient()
    for (const field of FIELD_CATALOG.filter((f) => !(f.displayOnly && f.type !== 'enum'))) {
      expect(isUnknown(patient[field.key])).toBe(true)
    }
  })

  it('asks which cancer first, and nothing else medical until that is answered', () => {
    expect([...shown({})]).toEqual(['cancer', 'patient_name', 'mrn'])
    expect([...shown({ cancer: 'another' })]).toEqual(['cancer', 'patient_name', 'mrn'])
    expect([...shown({ cancer: 'breast' })]).toEqual(['cancer', 'patient_name', 'mrn', 'age', 'diagnosis_confirmed'])
  })

  it('asks about a test only when the patient’s situation calls for it', () => {
    const surgery = shown({ ...confirmed, setting: 'early_operable', invasive: true, surgery_done: true, completed_5yr_endocrine: false })
    expect(surgery.has('test_recurrence')).toBe(true)
    expect(surgery.has('test_brca')).toBe(true)
    expect(surgery.has('test_esr1')).toBe(false)

    const metastatic = shown({ ...confirmed, setting: 'metastatic', metastatic_treatment_status: 'on_first_treatment' })
    expect(metastatic.has('test_esr1')).toBe(true)
    expect(metastatic.has('test_recurrence')).toBe(false)
    expect(metastatic.has('test_pdl1')).toBe(false)
  })

  it('asks for a date only once there is a test to date', () => {
    const base = { ...confirmed, setting: 'metastatic', metastatic_treatment_status: 'on_first_treatment' }
    expect(shown({ ...base, test_esr1: 'not_done' }).has('esr1_test_date')).toBe(false)
    expect(shown({ ...base, test_esr1: 'no_mutation' }).has('esr1_test_date')).toBe(true)
  })

  it('never asks for the cancer type, which is worked out from ER, PR and HER2', () => {
    expect(FIELD_CATALOG.some((field) => field.key === 'subtype')).toBe(false)
  })

  it('never shows the older answers the checker no longer reads', () => {
    for (const setting of ['early_operable', 'locally_advanced', 'metastatic']) {
      const keys = shown({ ...confirmed, setting, metastatic_treatment_status: 'progressed', surgery_done: true })
      for (const old of ['recurrence_assay_ordered', 'germline_testing_done', 'somatic_ngs_done', 'chemotherapy_feasibility']) {
        expect(keys.has(old)).toBe(false)
      }
    }
  })

  it('drops empty groups', () => {
    for (const group of visibleGroups(createPatient())) expect(group.fields.length).toBeGreaterThan(0)
  })
})
