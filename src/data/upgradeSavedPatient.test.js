import { describe, expect, it } from 'vitest'
import { UNKNOWN } from './patientModel.js'
import { loadPatient, PATIENT_STORAGE_KEY } from './sessionPersist.js'
import { upgradeSavedPatient } from './upgradeSavedPatient.js'

describe('patients saved before the test table', () => {
  it('keeps what maps cleanly', () => {
    expect(upgradeSavedPatient({
      germline_testing_done: 'none', somatic_ngs_done: 'both', pdl1_done: true, her2_reassessed_for_low: false,
      progressing_on_endocrine_therapy: true, recurrence_assay_ordered: 'oncotype_dx',
    })).toMatchObject({
      test_brca: 'not_done', test_panel: 'on_file', test_pdl1: 'on_file', test_her2_low: 'not_done',
      metastatic_treatment_status: 'progressed', test_recurrence: 'ordered',
      germline_testing_done: UNKNOWN, recurrence_assay_ordered: UNKNOWN,
    })
  })

  it('does not guess: an old “ESR1 tested” flag never said what the result was', () => {
    expect(upgradeSavedPatient({ esr1_tested_this_progression: true }).test_esr1).toBeUndefined()
    expect(upgradeSavedPatient({ esr1_tested_this_progression: false }).test_esr1).toBe('not_done')
    expect(upgradeSavedPatient({ progressing_on_endocrine_therapy: false }).metastatic_treatment_status).toBeUndefined()
  })

  it('chemotherapy counts as open only when every older answer says so', () => {
    const open = {
      chemotherapy_feasibility: 'feasible', prior_adjuvant_chemotherapy: false,
      chemotherapy_already_indicated: false, patient_declines_chemotherapy: false,
    }
    expect(upgradeSavedPatient(open).chemotherapy_decision).toBe('open')
    expect(upgradeSavedPatient({ ...open, chemotherapy_already_indicated: UNKNOWN }).chemotherapy_decision).toBeUndefined()
    expect(upgradeSavedPatient({ ...open, prior_adjuvant_chemotherapy: true }).chemotherapy_decision).toBe('given')
    expect(upgradeSavedPatient({ ...open, patient_declines_chemotherapy: true }).chemotherapy_decision).toBe('ruled_out')
  })

  it('never overwrites a newer answer, and running it twice changes nothing', () => {
    const once = upgradeSavedPatient({ germline_testing_done: 'none', test_brca: 'ordered' })
    expect(once.test_brca).toBe('ordered')
    expect(upgradeSavedPatient(once)).toEqual(once)
  })

  it('a patient saved before there was a choice of cancer is a breast cancer patient', () => {
    expect(upgradeSavedPatient({ er_status: 'positive' }).cancer).toBe('breast')
    expect(upgradeSavedPatient({ cancer: 'unknown', er_status: 'positive' }).cancer).toBe('unknown')
    expect(upgradeSavedPatient({ cancer: 'another' }).cancer).toBe('another')
    expect(upgradeSavedPatient({}).cancer).toBeUndefined()
  })

  it('runs when a saved patient is loaded', () => {
    const storage = { getItem: (key) => (key === PATIENT_STORAGE_KEY ? JSON.stringify({ germline_testing_done: 'panel' }) : null) }
    expect(loadPatient(storage)).toMatchObject({ test_brca: 'on_file', germline_testing_done: UNKNOWN })
  })
})
