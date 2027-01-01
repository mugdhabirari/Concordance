import { describe, expect, it } from 'vitest'
import { createPatient } from '../../data/patientModel.js'
import { createExamplePatient } from '../../data/examplePatients.js'
import { evaluateSession } from '../../engine/evaluate.js'
import { SITUATION, TEST_TABLE } from './testTable.js'

const today = new Date('2026-12-31T12:00:00Z')
const run = (fields, options) => evaluateSession(createPatient({ cancer: 'breast', ...fields }), { today, ...options })
const verdicts = (session) => Object.fromEntries(session.findings.map((f) => [f.row_id, f.verdict]))
const find = (session, id) => session.findings.find((f) => f.row_id === id)

const hormonePositive = { diagnosis_confirmed: true, er_status: 'positive', pr_status: 'positive', her2_status: 'negative' }
const afterSurgery = {
  ...hormonePositive, age: 58, menopausal_status: 'post', node_status: 'negative', setting: 'early_operable',
  invasive: true, surgery_done: true, completed_5yr_endocrine: false, chemotherapy_decision: 'open',
  test_brca: 'on_file', test_recurrence: 'not_done',
}
const onFirstTreatment = {
  ...hormonePositive, age: 62, setting: 'metastatic', metastatic_treatment_status: 'on_first_treatment',
  on_ai_and_cdk46: true, first_treatment_start_date: '2025-10-31', test_brca: 'on_file', test_panel: 'on_file',
}
const progressed = {
  ...hormonePositive, age: 66, setting: 'metastatic', metastatic_treatment_status: 'progressed',
  prior_endocrine_agent: 'AI', latest_progression_date: '2026-11-15', test_brca: 'on_file', test_panel: 'on_file',
  test_her2_low: 'on_file', test_pi3k: 'mutation_found', test_esr1: 'not_done',
}

describe('the five example patients', () => {
  const example = (id) => verdicts(evaluateSession(createExamplePatient(id, today), { today }))

  it('after surgery with 2 positive nodes', () => {
    expect(example('after-surgery')).toEqual({
      'ROW-RECURRENCE-SCORE': 'MISSING', 'ROW-BRCA-EARLY': 'MISSING', 'ROW-RECEPTORS': 'DONE', 'ROW-MRD': 'NOT_YET_RECOMMENDED',
    })
  })
  it('before menopause with 2 positive nodes', () => {
    expect(example('before-menopause')).toEqual({
      'ROW-RECURRENCE-SCORE': 'NOT_NEEDED', 'ROW-BRCA-EARLY': 'WAITING', 'ROW-RECEPTORS': 'DONE', 'ROW-MRD': 'NOT_YET_RECOMMENDED',
    })
  })
  it('stable on first treatment with an old ESR1 test', () => {
    expect(example('on-first-treatment')).toEqual({
      'ROW-ESR1-ON-TREATMENT': 'REPEAT', 'ROW-BRCA-METASTATIC': 'DONE', 'ROW-BROAD-PANEL': 'DONE',
    })
  })
  it('triple-negative cancer that has come back', () => {
    expect(example('triple-negative-return')).toEqual({
      'ROW-RECEPTORS-NEW-TUMOUR': 'REPEAT', 'ROW-PDL1': 'MISSING', 'ROW-BROAD-PANEL': 'MISSING', 'ROW-BRCA-METASTATIC': 'DONE',
    })
  })
  it('unfinished HER2 test is never marked done, and holds back what depends on it', () => {
    expect(example('her2-unfinished')).toEqual({
      'ROW-RECEPTORS-NEW-TUMOUR': 'REPEAT', 'ROW-BRCA-METASTATIC': 'CANT_TELL', 'ROW-PDL1': 'CANT_TELL',
      'ROW-PI3K': 'CANT_TELL', 'ROW-BROAD-PANEL': 'MISSING',
    })
  })
})

describe('the tree', () => {
  it.each([
    [{}, 'diagnosis is confirmed'],
    [{ diagnosis_confirmed: true }, 'has spread'],
    [{ diagnosis_confirmed: true, setting: 'metastatic' }, 'has progressed'],
    [{ diagnosis_confirmed: true, setting: 'early_operable' }, 'invasive'],
    [{ diagnosis_confirmed: true, setting: 'early_operable', invasive: true }, 'surgery'],
    [{ ...afterSurgery, completed_5yr_endocrine: 'unknown' }, '5 years'],
  ])('names the missing fact and never reads as all clear: %#', (fields, needed) => {
    const session = run(fields)
    expect(session.blocked_by).toContain(needed)
    expect(session.headline).toContain('Nothing can be checked yet')
    expect(session.fully_evaluated).toBe(false)
  })

  it.each([
    [{ diagnosis_confirmed: true, setting: 'local_recurrence' }],
    [{ diagnosis_confirmed: true, setting: 'early_operable', invasive: false }],
    [{ diagnosis_confirmed: false }],
  ])('says so when a situation is not covered: %#', (fields) => {
    const session = run(fields)
    expect(session.not_covered).toBeTruthy()
    expect(session.headline).toBe(session.not_covered)
    expect(session.findings).toEqual([])
  })

  it('does not ask about hormone therapy in triple-negative cancer', () => {
    const session = run({ ...afterSurgery, er_status: 'negative', pr_status: 'negative', completed_5yr_endocrine: 'unknown' })
    expect(session.situation.id).toBe(SITUATION.AFTER_SURGERY)
  })

  it('locally advanced cancer still gets the tests that apply, and names the one not covered', () => {
    const session = run({ ...afterSurgery, setting: 'locally_advanced', test_brca: 'not_done' })
    expect(verdicts(session)).toMatchObject({ 'ROW-BRCA-EARLY': 'MISSING', 'ROW-RECURRENCE-SCORE': 'NOT_COVERED' })
    expect(session.fully_evaluated).toBe(false)
  })
})

describe('HER2 result', () => {
  const type = (fields) => run({ ...afterSurgery, her2_status: 'unknown', ...fields }).cancer_type.id
  it.each([
    [{ her2_ihc_score: '3+' }, 'HER2_POSITIVE'],
    [{ her2_ihc_score: '2+', her2_ish_result: 'amplified' }, 'HER2_POSITIVE'],
    [{ her2_ihc_score: '2+', her2_ish_result: 'not_amplified' }, 'HR_POS_HER2_NEG'],
    [{ her2_ihc_score: '1+' }, 'HR_POS_HER2_NEG'],
    [{ her2_ihc_score: '2+' }, null],
    [{ her2_ihc_score: '2+', her2_ish_result: 'not_done' }, null],
    [{ her2_status: 'negative', her2_ihc_score: '3+' }, null],
    [{ her2_status: 'positive', her2_ihc_score: '0' }, null],
  ])('%o gives %s', (fields, expected) => expect(type(fields)).toBe(expected))
})

describe('recurrence score', () => {
  const verdict = (fields) => find(run({ ...afterSurgery, ...fields }), 'ROW-RECURRENCE-SCORE')?.verdict
  it.each([
    ['no positive nodes', {}, 'MISSING'],
    ['no positive nodes before menopause', { menopausal_status: 'pre', age: 40 }, 'MISSING'],
    ['1 to 3 nodes after menopause', { node_status: '1_to_3' }, 'MISSING'],
    ['1 to 3 nodes, not yet in menopause, over 50', { node_status: '1_to_3', menopausal_status: 'pre', age: 51 }, 'MISSING'],
    ['1 to 3 nodes, not yet in menopause, exactly 50', { node_status: '1_to_3', menopausal_status: 'pre', age: 50 }, 'NOT_NEEDED'],
    ['1 to 3 nodes, menopause and age unknown', { node_status: '1_to_3', menopausal_status: 'unknown', age: 'unknown' }, 'CANT_TELL'],
    ['4 or more nodes', { node_status: '4_plus' }, 'NOT_NEEDED'],
    ['nodes unknown', { node_status: 'unknown' }, 'CANT_TELL'],
    ['chemotherapy already given', { chemotherapy_decision: 'given' }, 'NOT_NEEDED'],
    ['chemotherapy ruled out', { chemotherapy_decision: 'ruled_out' }, 'NOT_NEEDED'],
    ['chemotherapy decision unknown', { chemotherapy_decision: 'unknown' }, 'CANT_TELL'],
    ['test state unknown', { test_recurrence: 'unknown' }, 'CANT_TELL'],
    ['ordered', { test_recurrence: 'ordered' }, 'WAITING'],
    ['sample failed', { test_recurrence: 'failed' }, 'REPEAT'],
    ['result on file', { test_recurrence: 'on_file' }, 'DONE'],
    ['HER2-positive cancer', { her2_status: 'positive' }, undefined],
  ])('%s', (_name, fields, expected) => expect(verdict(fields)).toBe(expected))

  it('shows ASCO and NICE side by side, with NICE supporting Prosigna after menopause', () => {
    const rows = find(run({ ...afterSurgery, node_status: '1_to_3' }), 'ROW-RECURRENCE-SCORE').comparison
    const byId = Object.fromEntries(rows.map((row) => [row.id, row]))
    expect(byId.prosigna).toMatchObject({ asco: 'inconclusive', nice: 'option' })
    expect(byId.mammaprint).toMatchObject({ asco: 'recommended', nice: 'not_recommended', disagree: true })
    expect(byId.oncotype_dx).toMatchObject({ asco: 'recommended', nice: 'option', disagree: false })
  })
  it('never lists Prosigna as a NICE option before menopause', () => {
    const rows = find(run({ ...afterSurgery, menopausal_status: 'pre', age: 40 }), 'ROW-RECURRENCE-SCORE').comparison
    expect(rows.find((row) => row.id === 'prosigna').nice).toBe('not_recommended')
  })
})

describe('inherited BRCA1/2 at diagnosis', () => {
  const verdict = (fields) => find(run({
    ...afterSurgery, test_brca: 'not_done', family_history_breast_ovarian: 'none',
    ancestry_high_risk_founder: false, personal_history_prior_breast_ca: false, ...fields,
  }), 'ROW-BRCA-EARLY').verdict
  it.each([
    [{ age: 65 }, 'MISSING'],
    [{ age: 66 }, 'NOT_NEEDED'],
    [{ age: 66, family_history_breast_ovarian: 'significant' }, 'MISSING'],
    [{ age: 66, personal_history_prior_breast_ca: true }, 'MISSING'],
    [{ age: 66, family_history_breast_ovarian: 'unknown' }, 'CANT_TELL'],
    [{ age: 'unknown' }, 'CANT_TELL'],
  ])('%o is %s', (fields, expected) => expect(verdict(fields)).toBe(expected))
})

describe('ESR1 in blood', () => {
  const during = (fields) => find(run({ ...onFirstTreatment, ...fields }), 'ROW-ESR1-ON-TREATMENT').verdict
  it.each([
    ['never tested, 14 months in', { test_esr1: 'not_done' }, 'MISSING'],
    ['6 months to the day', { test_esr1: 'not_done', first_treatment_start_date: '2026-06-30' }, 'MISSING'],
    ['not yet 6 months', { test_esr1: 'not_done', first_treatment_start_date: '2026-07-31' }, 'NOT_NEEDED'],
    ['start date unknown', { test_esr1: 'not_done', first_treatment_start_date: 'unknown' }, 'CANT_TELL'],
    ['start date in the future', { test_esr1: 'not_done', first_treatment_start_date: '2027-02-01' }, 'CANT_TELL'],
    ['other first treatment', { test_esr1: 'not_done', on_ai_and_cdk46: false }, 'NOT_NEEDED'],
    ['recent negative', { test_esr1: 'no_mutation', esr1_test_date: '2026-11-20' }, 'DONE'],
    ['negative from 3 months ago', { test_esr1: 'no_mutation', esr1_test_date: '2026-09-30' }, 'REPEAT'],
    ['negative with no date', { test_esr1: 'no_mutation' }, 'CANT_TELL'],
    ['old result with a mutation', { test_esr1: 'mutation_found' }, 'DONE'],
  ])('during first treatment: %s', (_name, fields, expected) => expect(during(fields)).toBe(expected))

  const after = (fields) => find(run({ ...progressed, ...fields }), 'ROW-ESR1-PROGRESSED').verdict
  it.each([
    ['not tested', {}, 'MISSING'],
    ['negative from before the progression', { test_esr1: 'no_mutation', esr1_test_date: '2026-06-01' }, 'REPEAT'],
    ['negative from after the progression', { test_esr1: 'no_mutation', esr1_test_date: '2026-12-01' }, 'DONE'],
    ['negative with no progression date', { test_esr1: 'no_mutation', esr1_test_date: '2026-12-01', latest_progression_date: 'unknown' }, 'CANT_TELL'],
    ['no hormone therapy yet', { prior_endocrine_agent: 'none' }, 'NOT_NEEDED'],
  ])('after progression: %s', (_name, fields, expected) => expect(after(fields)).toBe(expected))
})

describe('other metastatic tests', () => {
  const pi3k = (fields) => find(run({ ...progressed, ...fields }), 'ROW-PI3K').verdict
  it('a negative PIK3CA result in blood needs tissue, a positive one does not', () => {
    expect(pi3k({ test_pi3k: 'no_mutation', pi3k_sample: 'blood' })).toBe('REPEAT')
    expect(pi3k({ test_pi3k: 'no_mutation', pi3k_sample: 'tissue' })).toBe('DONE')
    expect(pi3k({ test_pi3k: 'no_mutation' })).toBe('CANT_TELL')
    expect(pi3k({ test_pi3k: 'mutation_found', pi3k_sample: 'blood' })).toBe('DONE')
  })
  it('a HER2-low status already in the pathology report counts as the reading', () => {
    const verdict = (fields) => find(run({ ...progressed, test_her2_low: 'not_done', ...fields }), 'ROW-HER2-LOW').verdict
    expect(verdict({})).toBe('MISSING')
    expect(verdict({ her2_status: 'low' })).toBe('DONE')
  })
})

describe('a changed rule', () => {
  it('one added row changes the answer for a patient already in the system', () => {
    const patient = { ...onFirstTreatment, test_esr1: 'no_mutation', esr1_test_date: '2025-10-31' }
    const before = TEST_TABLE.filter((row) => row.id !== 'ROW-ESR1-ON-TREATMENT')
    expect(run(patient, { table: before }).headline).toBe('Nothing missing among the tests Concordance checks.')
    expect(run(patient).headline).toBe('1 test to repeat or finish.')
  })
  it('a brand-new test needs a row and no engine change', () => {
    const row = {
      id: 'ROW-MADE-UP', test: 'Made-up test', when: [SITUATION.AFTER_SURGERY], types: 'any',
      field: 'made_up_test', sample: 'Blood', decides: 'nothing real',
    }
    const session = run({ ...afterSurgery, made_up_test: 'not_done' }, { table: [...TEST_TABLE, row] })
    expect(find(session, 'ROW-MADE-UP').verdict).toBe('MISSING')
  })
})

describe('structured test history', () => {
  const events = [
    { progression_event_id: 'p1', event_date: '2025-05-01', status: 'HISTORICAL' },
    { progression_event_id: 'p2', event_date: '2026-11-15', status: 'CURRENT' },
  ]
  const esr1 = (overrides) => ({
    molecular_test_id: 't1', test_id: 'esr1', modality: 'CTDNA', analytes: ['ESR1'], lifecycle_status: 'RESULTED',
    result_status: 'AVAILABLE', adequacy_status: 'ADEQUATE', result_date: '2026-12-01', progression_event_id: 'p2', ...overrides,
  })
  const verdict = (tests, fields = {}) => find(run({
    ...progressed, test_esr1: 'unknown', progression_events: events, current_progression_event_id: 'p2', molecular_tests: tests, ...fields,
  }), 'ROW-ESR1-PROGRESSED')?.verdict

  it('counts a result from this progression', () => expect(verdict([esr1()])).toBe('DONE'))
  it('does not count a result from an earlier progression', () =>
    expect(verdict([esr1({ progression_event_id: 'p1', result_date: '2025-06-01' })])).toBe('REPEAT'))
  it('ordered is not the same as done', () =>
    expect(verdict([esr1({ lifecycle_status: 'ORDERED', result_status: 'NO_RESULT', result_date: null })])).toBe('WAITING'))
  it('an insufficient sample is not done', () =>
    expect(verdict([esr1({ lifecycle_status: 'INSUFFICIENT', result_status: 'NO_RESULT', result_date: null })])).toBe('REPEAT'))
  it('an explicit empty history wins over the form answer', () =>
    expect(verdict([], { test_esr1: 'mutation_found' })).toBe('MISSING'))
  it('an invalid history is never read as done or missing', () => expect(verdict('not a list')).toBe('CANT_TELL'))
  it('a contradiction with an older answer has to be sorted out first', () =>
    expect(verdict([], { esr1_tested_this_progression: true })).toBe('CANT_TELL'))
})

it('gives the same answer every time and does not change the patient', () => {
  const patient = createExamplePatient('on-first-treatment', today)
  const copy = structuredClone(patient)
  expect(evaluateSession(patient, { today })).toEqual(evaluateSession(patient, { today }))
  expect(patient).toEqual(copy)
})
