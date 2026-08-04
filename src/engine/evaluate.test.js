import { describe, it, expect } from 'vitest'
import { createPatient } from '../data/patientModel.js'
import { evaluateSession } from './evaluate.js'
import { STATUS, ELIGIBILITY, IMPLEMENTATION_STATUS } from './status.js'

// The D1 worked example: early-stage, postmenopausal, node-negative, HR+/HER2−,
// grade 2, 2.2 cm, treatment-naive, no recurrence assay ordered. R-0 is open, so
// the recurrence-assay decision is genuinely pending.
function workedExampleD1() {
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

describe('T6 — session output contract (spec §6)', () => {
  const session = evaluateSession(workedExampleD1(), { today: new Date('2026-07-24') })

  it('has the session-level shape', () => {
    for (const k of ['patient_summary', 'decisions', 'order_set', 'tissue_conflicts', 'timing_risks', 'completeness_verdict', 'kb_version', 'evaluated_at']) {
      expect(session).toHaveProperty(k)
    }
  })

  it('stamps the KB version on the session (spec §9.7)', () => {
    expect(session.kb_version).toBeTruthy()
    expect(session.kb_version.spec).toContain('concordance_decision_logic_v2')
  })

  it('derives subtype in the summary, never asked', () => {
    expect(session.patient_summary.subtype).toBe('HR_POS_HER2_NEG')
  })

  const d1 = session.decisions.find((d) => d.decision_id === 'D1')

  it('D1 is PENDING with an omission flag (no assay ordered)', () => {
    expect(d1.decision_status).toBe(STATUS.PENDING)
    expect(d1.implementation_status).toBe(IMPLEMENTATION_STATUS.IMPLEMENTED)
    expect(d1.omission_flag).toBe(true)
  })

  it('D1 utility gate is open, with rule id and reason', () => {
    expect(d1.utility.open).toBe(true)
    expect(d1.utility.rule_id).toBe('R-0')
    expect(d1.utility.reason).toBeTruthy()
  })

  it('every gate_checklist line carries requirement, the patient value, and met (anti-vagueness)', () => {
    const onc = d1.tests.find((t) => t.test_id === 'oncotype_dx')
    expect(onc.gate_checklist.length).toBeGreaterThan(0)
    for (const g of onc.gate_checklist) {
      expect(g.rule_id).toBeTruthy()
      expect(g.requirement).toBeTruthy()
      expect(g).toHaveProperty('patient_value')
      expect(typeof g.met === 'boolean' || g.met === 'unknown').toBe(true)
    }
    // Oncotype is eligible for this patient (size>1, grade 2).
    expect(onc.eligibility).toBe(ELIGIBILITY.ELIGIBLE)
  })

  it('ASCO and NICE positions are separate fields (never merged, G-5)', () => {
    const onc = d1.tests.find((t) => t.test_id === 'oncotype_dx')
    expect(onc).toHaveProperty('asco_fit')
    expect(onc).toHaveProperty('nice_fit')
    expect(onc.asco_fit).toBe('recommended')
    expect(onc.nice_fit).toBe('option_if_intermediate_risk')
    expect(onc.guidelines_disagree).toBe(true)
  })

  it('company claim and neutral view are distinct fields (G-6)', () => {
    const onc = d1.tests.find((t) => t.test_id === 'oncotype_dx')
    expect(onc.claim.company_claim).toBeTruthy()
    expect(onc.claim.neutral_view).toBeTruthy()
  })

  it('every displayed test carries kb_source_ids (no source, no display)', () => {
    for (const t of d1.tests) {
      expect(Array.isArray(t.kb_source_ids)).toBe(true)
      expect(t.kb_source_ids.length).toBeGreaterThan(0)
    }
  })

  it('order set includes the D1 tumor-RNA bucket', () => {
    expect(session.order_set.some((o) => o.decisions.includes('D1'))).toBe(true)
  })

  it('completeness verdict is present and counts D1 as pending', () => {
    expect(session.completeness_verdict.confirmed_pending).toBe(1)
    expect(session.completeness_verdict.confirmed_omissions).toBe(1)
    expect(session.completeness_verdict.headline).toContain('confirmed omission')
  })
})

describe('T6 — all-unknown patient never throws and blocks cleanly (G-1/G-2)', () => {
  it('produces a session where nothing is fabricated', () => {
    const session = evaluateSession(createPatient(), { today: new Date('2026-07-24') })
    // diagnosis unknown -> every decision NEEDS_INFORMATION via G-2; nothing pending.
    expect(session.completeness_verdict.confirmed_pending).toBe(0)
    for (const d of session.decisions) {
      expect(d.decision_status).toBe(STATUS.NEEDS_INFORMATION)
    }
  })
})
