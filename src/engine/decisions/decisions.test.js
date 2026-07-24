import { describe, it, expect } from 'vitest'
import { createPatient } from '../../data/patientModel.js'
import { STATUS, ELIGIBILITY } from '../status.js'
import * as d1 from './d1.js'
import * as d2 from './d2.js'
import * as d3 from './d3.js'
import * as d4 from './d4.js'
import * as d5 from './d5.js'
import * as d6 from './d6.js'
import * as d7 from './d7.js'

// A canonical D1-pending patient: early HR+/HER2−, treatment-naive, R-0 open.
function d1Pending(overrides = {}) {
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
    patient_declines_chemotherapy: false,
    ecog_performance_status: '1',
    histologic_grade: '2',
    tumor_size_cm: 2.0,
    ...overrides,
  })
}

describe('D1 — trigger status coverage', () => {
  it('PENDING for a valid early HR+/HER2− treatment-naive patient', () => {
    expect(d1.trigger(d1Pending()).status).toBe(STATUS.PENDING)
  })
  it('NOT_APPLICABLE when setting is metastatic', () => {
    expect(d1.trigger(d1Pending({ setting: 'metastatic' })).status).toBe(STATUS.NOT_APPLICABLE)
  })
  it('NOT_APPLICABLE when subtype is TNBC', () => {
    const p = d1Pending({ er_status: 'negative', pr_status: 'negative' })
    expect(d1.trigger(p).status).toBe(STATUS.NOT_APPLICABLE)
  })
  it('INDETERMINATE when a required trigger field is unknown', () => {
    const p = d1Pending({ invasive: 'unknown' })
    const r = d1.trigger(p)
    expect(r.status).toBe(STATUS.INDETERMINATE)
    expect(r.missing_field).toBe('invasive')
  })
})

describe('D1 — R-0 utility gate coverage', () => {
  it('open when the chemotherapy decision is genuinely undecided', () => {
    expect(d1.utilityGate(d1Pending()).open).toBe(true)
  })
  it('CLOSED_BY_UTILITY with 4+ nodes', () => {
    const r = d1.utilityGate(d1Pending({ node_status: '4_plus' }))
    expect(r.status).toBe(STATUS.CLOSED_BY_UTILITY)
    expect(r.closed_by).toBe('R0-c1')
  })
  it('CLOSED_BY_UTILITY when chemotherapy already indicated', () => {
    expect(d1.utilityGate(d1Pending({ chemotherapy_already_indicated: true })).status).toBe(STATUS.CLOSED_BY_UTILITY)
  })
  it('CLOSED_BY_UTILITY premenopausal with 1–3 nodes (RxPONDER)', () => {
    const r = d1.utilityGate(d1Pending({ menopausal_status: 'pre', node_status: '1_to_3' }))
    expect(r.status).toBe(STATUS.CLOSED_BY_UTILITY)
    expect(r.closed_by).toBe('R0-c3')
  })
  it('CLOSED_BY_UTILITY when patient declines chemotherapy', () => {
    expect(d1.utilityGate(d1Pending({ patient_declines_chemotherapy: true })).status).toBe(STATUS.CLOSED_BY_UTILITY)
  })
  it('INDETERMINATE when an R-0 input is unknown and no condition fires', () => {
    const r = d1.utilityGate(d1Pending({ node_status: 'unknown' }))
    expect(r.status).toBe(STATUS.INDETERMINATE)
    expect(r.missing_field).toBe('node_status')
  })
  it('DISABLES the unsourced grade-3/size-5cm exclusion (prime directive)', () => {
    // grade 3 + size 6cm must NOT close the decision (that rule is disabled).
    const r = d1.utilityGate(d1Pending({ histologic_grade: '3', tumor_size_cm: 6.0 }))
    expect(r.open).toBe(true)
    expect(r.disabled_rules.some((d) => d.id === 'R0-c4')).toBe(true)
  })
  it('DISABLES the comorbidity/chemo_not_feasible exclusion', () => {
    const r = d1.utilityGate(d1Pending({ significant_comorbidity: true }))
    expect(r.open).toBe(true)
    expect(r.disabled_rules.some((d) => d.id === 'R0-e3')).toBe(true)
  })
})

describe('D1 — eligibility gates', () => {
  it('HER2-positive fails E1-2 (HR+/HER2− hard stop)', () => {
    const p = d1Pending({ her2_status: 'positive' })
    // subtype would not be HR_POS here, but eligibility is per-test and checks receptors directly
    const onc = d1.eligibility(p).find((t) => t.test_id === 'oncotype_dx')
    expect(onc.eligibility).toBe(ELIGIBILITY.NOT_ELIGIBLE)
    expect(onc.failed_gate).toBe('E1-2')
  })
  it('Prosigna not eligible for premenopausal (E1-4)', () => {
    const pro = d1.eligibility(d1Pending({ menopausal_status: 'pre' })).find((t) => t.test_id === 'prosigna')
    expect(pro.eligibility).toBe(ELIGIBILITY.NOT_ELIGIBLE)
    expect(pro.failed_gate).toBe('E1-4')
  })
  it('gate_checklist shows requirement, patient value, and met for each gate', () => {
    const onc = d1.eligibility(d1Pending()).find((t) => t.test_id === 'oncotype_dx')
    expect(onc.gate_checklist.length).toBeGreaterThan(0)
    for (const g of onc.gate_checklist) {
      expect(g).toHaveProperty('rule_id')
      expect(g).toHaveProperty('requirement')
      expect(g).toHaveProperty('patient_value')
      expect(g).toHaveProperty('met')
    }
  })
  it('Oncotype eligible for post, node-neg, grade 2, size 2cm', () => {
    const onc = d1.eligibility(d1Pending()).find((t) => t.test_id === 'oncotype_dx')
    expect(onc.eligibility).toBe(ELIGIBILITY.ELIGIBLE)
  })
})

describe('D1 — guideline fit (from KB, never merged)', () => {
  it('post + node-negative: ASCO recommends Oncotype; NICE conditions it (disagreement flagged)', () => {
    const fits = d1.fit(d1Pending())
    const onc = fits.find((f) => f.test_id === 'oncotype_dx')
    expect(onc.asco_fit).toBe('recommended')
    expect(onc.nice_fit).toBe('option_if_intermediate_risk')
    expect(onc.guidelines_disagree).toBe(true)
  })
  it('post + node-negative: NICE does not recommend MammaPrint', () => {
    const mp = d1.fit(d1Pending()).find((f) => f.test_id === 'mammaprint')
    expect(mp.nice_fit).toBe('not_recommended')
  })
  it('INDETERMINATE fit when menopausal status unknown', () => {
    const onc = d1.fit(d1Pending({ menopausal_status: 'unknown' })).find((f) => f.test_id === 'oncotype_dx')
    expect(onc.asco_fit).toBe('indeterminate')
  })
})

describe('D1 — claim provenance (company vs neutral kept distinct)', () => {
  it('Oncotype surfaces a company predictive claim and a distinct neutral view', () => {
    const onc = d1.claims().find((c) => c.test_id === 'oncotype_dx')
    expect(onc.company_claim).toBeTruthy()
    expect(onc.neutral_view).toBeTruthy()
    expect(onc.has_company_predictive_gap).toBe(true)
  })
  it('Prosigna is prognostic-only (no predictive gap)', () => {
    const pro = d1.claims().find((c) => c.test_id === 'prosigna')
    expect(pro.has_company_predictive_gap).toBe(false)
  })
})

describe('D1 — timing + G-7', () => {
  it('flags Oncotype when target start precedes the ~2 week turnaround', () => {
    const p = d1Pending({ treatment_start_target_date: '2026-07-28' })
    const onc = d1.timing(p, new Date('2026-07-24')).find((t) => t.test_id === 'oncotype_dx')
    expect(onc.turnaround_days).toBe(14)
    expect(onc.timing_flag).toBe('RESULT_MAY_ARRIVE_AFTER_DECISION_POINT')
  })
})

// ── Tier 2 decisions: trigger status coverage ────────────────────────────────
// (CLOSED_BY_UTILITY is a D1/Tier-1 status; Tier 2 is trigger-only per §1.1.)

describe('D2 — hereditary (trigger core, sourced)', () => {
  it('PENDING when diagnosis confirmed and no germline test', () => {
    const p = createPatient({ diagnosis_confirmed: true, germline_testing_done: 'none' })
    expect(d2.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('NOT_APPLICABLE when germline panel already done', () => {
    const p = createPatient({ diagnosis_confirmed: true, germline_testing_done: 'panel' })
    expect(d2.trigger(p).status).toBe(STATUS.NOT_APPLICABLE)
  })
  it('INDETERMINATE when diagnosis unknown', () => {
    expect(d2.trigger(createPatient({ germline_testing_done: 'none' })).status).toBe(STATUS.INDETERMINATE)
  })
  it('surgery urgency HIGH when surgery planned and untested', () => {
    const p = createPatient({ surgery_planned: true, germline_testing_done: 'none' })
    expect(d2.surgeryUrgency(p).urgency).toBe('HIGH')
  })
  it('eligibility is NOT_IMPLEMENTED (Tier 2)', () => {
    expect(d2.eligibility().eligibility).toBe(ELIGIBILITY.NOT_IMPLEMENTED)
  })
  it('the simplified NCCN risk criteria are disabled, not implemented', () => {
    expect(d2.meta.disabled_criteria).toBeTruthy()
  })
})

describe('D3 — HER2-low reassessment (unknown HER2 is an affirmative trigger)', () => {
  it('PENDING for metastatic HER2-negative not yet reassessed', () => {
    const p = createPatient({ setting: 'metastatic', her2_status: 'negative', her2_reassessed_for_low: false })
    expect(d3.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('PENDING when HER2 is unknown (warrants reassessment, not a data block)', () => {
    const p = createPatient({ setting: 'metastatic', her2_status: 'unknown', her2_reassessed_for_low: false })
    expect(d3.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('NOT_APPLICABLE once reassessed', () => {
    const p = createPatient({ setting: 'metastatic', her2_status: 'negative', her2_reassessed_for_low: true })
    expect(d3.trigger(p).status).toBe(STATUS.NOT_APPLICABLE)
  })
  it('NOT_APPLICABLE when HER2 is low (already on the spectrum)', () => {
    const p = createPatient({ setting: 'metastatic', her2_status: 'low', her2_reassessed_for_low: false })
    expect(d3.trigger(p).status).toBe(STATUS.NOT_APPLICABLE)
  })
})

describe('D4 — targetable alteration (trigger + modality)', () => {
  it('PENDING for metastatic HR+/HER2− never profiled', () => {
    const p = createPatient({ setting: 'metastatic', er_status: 'positive', her2_status: 'negative', somatic_ngs_done: 'none' })
    expect(d4.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('ctDNA preferred when tissue exhausted', () => {
    expect(d4.modality(createPatient({ tissue_adequacy: 'exhausted' })).preferred).toBe('ctDNA')
  })
})

describe('D5 — endocrine resistance (per-progression)', () => {
  it('PENDING for metastatic HR+/HER2− progressing, ESR1 untested this progression', () => {
    const p = createPatient({ setting: 'metastatic', er_status: 'positive', her2_status: 'negative', progressing_on_endocrine_therapy: true, esr1_tested_this_progression: false })
    expect(d5.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('per-progression reset reopens on a fresh progression', () => {
    const p = createPatient({ progressing_on_endocrine_therapy: true, esr1_tested_this_progression: false })
    expect(d5.perProgressionReset(p).reopens).toBe(true)
  })
  it('modality prefers ctDNA', () => {
    expect(d5.modality().preferred).toBe('ctDNA')
  })
})

describe('D6 — immunotherapy in TNBC', () => {
  it('PENDING for metastatic TNBC without PD-L1', () => {
    const p = createPatient({ setting: 'metastatic', er_status: 'negative', pr_status: 'negative', her2_status: 'negative', pdl1_done: false })
    expect(d6.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('carries the non-interchangeability warning and disabled mapping', () => {
    expect(d6.meta.interchangeability_warning).toBeTruthy()
    expect(d6.meta.disabled_criteria).toBeTruthy()
  })
})

describe('D7 — tumor-agnostic (folds into D4)', () => {
  it('PENDING for a refractory patient (line >= 2) never profiled', () => {
    const p = createPatient({ setting: 'metastatic', current_line_of_therapy: 3, somatic_ngs_done: 'none' })
    expect(d7.trigger(p).status).toBe(STATUS.PENDING)
  })
  it('consolidation folds into D4', () => {
    expect(d7.consolidation().fold_into).toBe('D4')
  })
})
