import { describe, it, expect } from 'vitest'
import { createPatient } from '../data/patientModel.js'
import { DECISIONS } from './decisions/index.js'
import { evaluateDecision } from './evaluateDecision.js'
import {
  consolidateOrderSet,
  tissueConflictReport,
  timingSummary,
  completenessVerdict,
} from './crossDecision.js'
import { STATUS, SPECIMEN } from './status.js'

function multiPotential() {
  return createPatient({
    diagnosis_confirmed: true,
    setting: 'metastatic',
    er_status: 'positive',
    pr_status: 'positive',
    her2_status: 'negative',
    her2_reassessed_for_low: false,
    germline_testing_done: 'none',
    somatic_ngs_done: 'none',
    progressing_on_endocrine_therapy: true,
    esr1_tested_this_progression: false,
    current_line_of_therapy: 3,
    tissue_adequacy: 'limited',
  })
}

function confirmedD1() {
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
    histologic_grade: '2',
    tumor_size_cm: 2,
    recurrence_assay_ordered: 'none',
    germline_testing_done: 'panel',
  })
}

function evaluateAll(patient, today = new Date('2026-07-24')) {
  return DECISIONS.map((mod) => evaluateDecision(mod, patient, today))
}

describe('T5 — cross-decision safety resolution', () => {
  it('maps matching Tier-2 triggers to POTENTIALLY_PENDING', () => {
    const evals = evaluateAll(multiPotential())
    const potential = evals
      .filter((d) => d.decision_status === STATUS.POTENTIALLY_PENDING)
      .map((d) => d.decision_id)
    expect(potential.sort()).toEqual(['D2', 'D3', 'D4', 'D5', 'D7'])
  })

  it('does not put Tier-2 potential findings in the confirmed order set', () => {
    expect(consolidateOrderSet(evaluateAll(multiPotential()))).toEqual([])
  })

  it('includes a confirmed D1 recommendation in the tumor-RNA order set', () => {
    const orderSet = consolidateOrderSet(evaluateAll(confirmedD1()))
    expect(orderSet).toHaveLength(1)
    expect(orderSet[0].specimen_bucket).toBe(SPECIMEN.TUMOR_RNA)
    expect(orderSet[0].decisions).toEqual(['D1'])
  })

  it('does not report a confirmed tissue conflict from provisional findings', () => {
    const patient = multiPotential()
    expect(tissueConflictReport(evaluateAll(patient), patient)).toBeNull()
  })

  it('counts potential omissions separately from confirmed omissions', () => {
    const patient = multiPotential()
    const evals = evaluateAll(patient)
    const { timing_risks } = timingSummary(evals)
    const verdict = completenessVerdict(evals, null, timing_risks)
    expect(verdict.confirmed_pending).toBe(0)
    expect(verdict.confirmed_omissions).toBe(0)
    expect(verdict.potential_pending).toBe(5)
    expect(verdict.potential_omissions).toBe(5)
    expect(verdict.headline).toContain('5 potential omissions')
  })
})
