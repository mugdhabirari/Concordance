// T10 — the unknown-field paths. Spec G-1: any rule needing an unknown field
// returns NEEDS_INFORMATION, naming the field; never defaults, never infers. One
// path per decision trigger, plus D1's R-0/eligibility/fit unknown paths, the
// Kleene combinators, subtype indeterminacy, and the Tier-2 disabled surfaces.

import { describe, it, expect } from 'vitest'
import { createPatient, deriveSubtype } from '../data/patientModel.js'
import { STATUS, ELIGIBILITY, IMPLEMENTATION_STATUS } from './status.js'
import { triAnd, triOr, triNot, cmpEq, cmpIn, cmpGt, cmpGte, TRI_UNKNOWN } from './triLogic.js'
import * as d1 from './decisions/d1.js'
import * as d2 from './decisions/d2.js'
import * as d3 from './decisions/d3.js'
import * as d4 from './decisions/d4.js'
import * as d5 from './decisions/d5.js'
import * as d6 from './decisions/d6.js'
import * as d7 from './decisions/d7.js'

describe('Kleene combinators propagate unknown correctly', () => {
  it('triAnd', () => {
    expect(triAnd(true, true)).toBe(true)
    expect(triAnd(true, false)).toBe(false)
    expect(triAnd(true, TRI_UNKNOWN)).toBe(TRI_UNKNOWN)
    expect(triAnd(false, TRI_UNKNOWN)).toBe(false) // false forces
  })
  it('triOr', () => {
    expect(triOr(false, false)).toBe(false)
    expect(triOr(true, TRI_UNKNOWN)).toBe(true) // true forces
    expect(triOr(false, TRI_UNKNOWN)).toBe(TRI_UNKNOWN)
  })
  it('triNot', () => {
    expect(triNot(true)).toBe(false)
    expect(triNot(false)).toBe(true)
    expect(triNot(TRI_UNKNOWN)).toBe(TRI_UNKNOWN)
  })
  it('comparators return unknown on unanswered fields', () => {
    expect(cmpEq('unknown', 'x')).toBe(TRI_UNKNOWN)
    expect(cmpIn('unknown', ['x'])).toBe(TRI_UNKNOWN)
    expect(cmpGt('unknown', 1)).toBe(TRI_UNKNOWN)
    expect(cmpGte('unknown', 1)).toBe(TRI_UNKNOWN)
    expect(cmpGt('notanumber', 1)).toBe(TRI_UNKNOWN)
  })
})

describe('deriveSubtype indeterminate paths (never infer)', () => {
  it('unknown HER2 -> INDETERMINATE', () => {
    expect(deriveSubtype(createPatient({ er_status: 'positive' }))).toBe('INDETERMINATE')
  })
  it('unknown ER with HER2-negative -> INDETERMINATE', () => {
    expect(deriveSubtype(createPatient({ her2_status: 'negative' }))).toBe('INDETERMINATE')
  })
  it('ER-negative but PR unknown -> INDETERMINATE (cannot confirm TNBC)', () => {
    expect(deriveSubtype(createPatient({ er_status: 'negative', her2_status: 'negative' }))).toBe('INDETERMINATE')
  })
})

describe('D1 unknown-field paths', () => {
  const okBase = {
    diagnosis_confirmed: true, setting: 'early_operable', invasive: true,
    er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
    treatment_naive: true, personal_history_prior_breast_ca: false,
    prior_neoadjuvant_therapy: false, prior_adjuvant_chemotherapy: false,
    node_status: 'negative', menopausal_status: 'post',
    chemotherapy_already_indicated: false, patient_declines_chemotherapy: false,
    chemotherapy_feasibility: 'feasible',
    ecog_performance_status: '1', histologic_grade: '2', tumor_size_cm: 2.0,
  }
  it('trigger NEEDS_INFORMATION names unknown setting', () => {
    const r = d1.trigger(createPatient({ ...okBase, setting: 'unknown' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('setting')
  })
  it('trigger NEEDS_INFORMATION via unresolvable subtype names a receptor', () => {
    const r = d1.trigger(createPatient({ ...okBase, her2_status: 'unknown' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('her2_status')
  })
  it('R-0 NEEDS_INFORMATION names unknown ecog when nothing else fires', () => {
    const r = d1.utilityGate(createPatient({ ...okBase, ecog_performance_status: 'unknown' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('ecog_performance_status')
  })
  it('eligibility INDETERMINATE when a gate field is unknown', () => {
    const onc = d1.eligibility(createPatient({ ...okBase, histologic_grade: 'unknown', tumor_size_cm: 'unknown', node_status: 'negative' }))
      .find((t) => t.test_id === 'oncotype_dx')
    expect(onc.eligibility).toBe(ELIGIBILITY.INDETERMINATE)
  })
  it('fit indeterminate when node_status unknown (NICE keyed by node)', () => {
    const onc = d1.fit(createPatient({ ...okBase, node_status: 'unknown' })).find((t) => t.test_id === 'oncotype_dx')
    expect(onc.asco_fit).toBe('indeterminate')
    expect(onc.nice_fit).toBe('indeterminate')
  })
  it('fit not_applicable at 4+ nodes (blocked)', () => {
    const onc = d1.fit(createPatient({ ...okBase, node_status: '4_plus' })).find((t) => t.test_id === 'oncotype_dx')
    expect(onc.asco_fit).toBe('not_applicable')
    expect(onc.nice_fit).toBe('not_applicable')
  })
})

describe('Tier-2 trigger NEEDS_INFORMATION paths', () => {
  it('D3 NEEDS_INFORMATION when reassessment flag unknown', () => {
    const r = d3.trigger(createPatient({ setting: 'metastatic', her2_status: 'negative' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('her2_reassessed_for_low')
  })
  it('D4 NEEDS_INFORMATION via unresolvable subtype', () => {
    const r = d4.trigger(createPatient({ setting: 'metastatic', somatic_ngs_done: 'none' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
  })
  it('D5 NEEDS_INFORMATION when progression flag unknown', () => {
    const r = d5.trigger(createPatient({ setting: 'metastatic', er_status: 'positive', her2_status: 'negative' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
  })
  it('D6 NEEDS_INFORMATION when pdl1 flag unknown', () => {
    const r = d6.trigger(createPatient({ setting: 'metastatic', er_status: 'negative', pr_status: 'negative', her2_status: 'negative' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('pdl1_done')
  })
  it('D7 NEEDS_INFORMATION when line-of-therapy unknown', () => {
    const r = d7.trigger(createPatient({ setting: 'metastatic', somatic_ngs_done: 'none' }))
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.missing_field).toBe('current_line_of_therapy')
  })
})

describe('Tier-2 disabled surfaces (no assay recommendation)', () => {
  const mods = { d2, d3, d4, d5, d6, d7 }
  for (const [name, mod] of Object.entries(mods)) {
    it(`${name}: eligibility/fit/timing all NOT_IMPLEMENTED`, () => {
      expect(mod.eligibility().status).toBe(IMPLEMENTATION_STATUS.NOT_IMPLEMENTED)
      expect(mod.fit().status).toBe(IMPLEMENTATION_STATUS.NOT_IMPLEMENTED)
      expect(mod.timing().status).toBe(IMPLEMENTATION_STATUS.NOT_IMPLEMENTED)
    })
  }
})
