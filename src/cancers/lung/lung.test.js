import { describe, expect, it } from 'vitest'
import { createPatient } from '../../data/patientModel.js'
import { createExamplePatient } from '../../data/examplePatients.js'
import { visibleFieldKeys } from '../../data/intakeVisibility.js'
import { loadPatient, savePatient } from '../../data/sessionPersist.js'
import { evaluateSession } from '../../engine/evaluate.js'
import { DRIVER_GENES } from './fields.js'

const today = new Date('2027-01-01T12:00:00Z')
const run = (fields) => evaluateSession(createPatient({ cancer: 'lung', diagnosis_confirmed: true, ...fields }), { today })
const verdicts = (session) => Object.fromEntries(session.findings.map((f) => [f.row_id, f.verdict]))
const find = (session, id) => session.findings.find((f) => f.row_id === id)

const fullTissueReport = { lung_gene_test: 'on_file', lung_gene_found: 'none', lung_genes_reported: DRIVER_GENES, lung_gene_sample: 'tissue' }
const operable = {
  lung_cell_type: 'adenocarcinoma', lung_setting: 'operable', lung_stage: 'II', lung_drug_plan: 'open',
  lung_gene_test: 'not_done', lung_pdl1: 'not_done',
}
const starting = {
  lung_cell_type: 'adenocarcinoma', lung_setting: 'metastatic', lung_treatment_status: 'not_started',
  ...fullTissueReport, lung_pdl1: 'on_file',
}
const progressed = {
  ...starting, lung_treatment_status: 'progressed', lung_last_treatment: 'with_immunotherapy',
  lung_met_protein: 'not_done', lung_her2_protein: 'not_done',
}
const afterTargeted = {
  ...progressed, lung_last_treatment: 'targeted', lung_gene_found: 'EGFR', lung_gene_retest: 'not_done', lung_new_biopsy: 'not_done',
}

describe('the five lung examples', () => {
  const example = (id) => verdicts(evaluateSession(createExamplePatient(id, today), { today }))

  it('only EGFR and ALK tested', () =>
    expect(example('lung-two-genes')).toEqual({ 'LUNG-PANEL': 'REPEAT', 'LUNG-PDL1': 'DONE' }))
  it('nothing found in blood', () =>
    expect(example('lung-blood-negative')).toEqual({ 'LUNG-PANEL': 'REPEAT', 'LUNG-PDL1': 'MISSING' }))
  it('EGFR, progressed on osimertinib', () =>
    expect(example('lung-egfr-progressed')).toEqual({
      'LUNG-GENES-AGAIN': 'MISSING', 'LUNG-NEW-BIOPSY': 'MISSING', 'LUNG-HER2-PROTEIN': 'MISSING', 'LUNG-MET-PROTEIN': 'NOT_NEEDED',
    }))
  it('stage II, before surgery', () =>
    expect(example('lung-before-surgery')).toEqual({
      'LUNG-GENES-SURGERY': 'MISSING', 'LUNG-PDL1-SURGERY': 'WAITING', 'LUNG-MRD': 'NOT_YET_RECOMMENDED',
    }))
  it('KRAS, progressed on immunotherapy', () =>
    expect(example('lung-after-chemo-immuno')).toEqual({
      'LUNG-PANEL': 'DONE', 'LUNG-PDL1': 'DONE', 'LUNG-MET-PROTEIN': 'MISSING', 'LUNG-HER2-PROTEIN': 'MISSING',
    }))
})

describe('the lung tree', () => {
  it.each([
    [{ lung_setting: 'operable' }, 'Can be removed by surgery'],
    [{ lung_setting: 'not_operable' }, 'Stage III, cannot be removed by surgery'],
    [{ lung_setting: 'metastatic', lung_treatment_status: 'not_started' }, 'Metastatic, starting treatment'],
    [{ lung_setting: 'metastatic', lung_treatment_status: 'on_treatment' }, 'Metastatic, on treatment'],
    [{ lung_setting: 'metastatic', lung_treatment_status: 'progressed', lung_last_treatment: 'targeted' }, 'Metastatic, progressed on a targeted drug'],
    [{ lung_setting: 'metastatic', lung_treatment_status: 'progressed', lung_last_treatment: 'chemotherapy_only' }, 'Metastatic, progressed after chemotherapy or immunotherapy'],
  ])('%o', (fields, label) => expect(run({ lung_cell_type: 'squamous', ...fields }).situation.label).toBe(label))

  it('small cell is not covered, and never reads as all clear', () => {
    const session = run({ lung_cell_type: 'small_cell', lung_setting: 'metastatic' })
    expect(session.findings).toEqual([])
    expect(session.headline).toContain('not covered yet')
  })
  it.each([
    [{}, 'whether this is small cell or non-small cell lung cancer'],
    [{ lung_cell_type: 'squamous' }, 'whether the cancer can be removed or has spread'],
    [{ lung_cell_type: 'squamous', lung_setting: 'metastatic' }, 'whether treatment has started and whether the cancer has progressed'],
    [{ lung_cell_type: 'squamous', lung_setting: 'metastatic', lung_treatment_status: 'progressed' }, 'the last treatment before the cancer progressed'],
  ])('%o asks for what is missing', (fields, need) => expect(run(fields).blocked_by).toBe(need))
})

describe('a gene report counts only for the genes it covers', () => {
  const panel = (fields) => find(run({ ...starting, ...fields }), 'LUNG-PANEL')

  it('all ten genes on tissue, nothing found', () => expect(panel({}).verdict).toBe('DONE'))
  it.each(DRIVER_GENES)('leaving out %s means the panel is unfinished', (gene) => {
    const finding = panel({ lung_genes_reported: DRIVER_GENES.filter((item) => item !== gene) })
    expect(finding.verdict).toBe('REPEAT')
    expect(finding.reason).toContain(gene)
  })
  it('names every gene still missing, in plain words', () =>
    expect(panel({ lung_genes_reported: ['EGFR', 'ALK'] }).reason)
      .toBe('Nothing found so far, but the report does not cover ROS1, BRAF, KRAS, NTRK, MET exon 14, RET, HER2 (ERBB2) and NRG1.'))
  it('blood alone with nothing found goes back to tissue', () => expect(panel({ lung_gene_sample: 'blood' }).verdict).toBe('REPEAT'))
  it('blood and tissue together with nothing found is done', () => expect(panel({ lung_gene_sample: 'both' }).verdict).toBe('DONE'))
  it('a change found in blood counts, and the answer names it', () => {
    const finding = panel({ lung_gene_found: 'ALK', lung_genes_reported: ['EGFR', 'ALK'], lung_gene_sample: 'blood' })
    expect(finding.verdict).toBe('DONE')
    expect(finding.reason).toBe('Result on file: ALK change found.')
  })
  it('no genes ticked is unknown, not "none covered"', () => {
    expect(panel({ lung_genes_reported: [] }).verdict).toBe('CANT_TELL')
    expect(panel({ lung_genes_reported: 'unknown' }).verdict).toBe('CANT_TELL')
  })
  it('stage III needs only EGFR from the same report', () => {
    const egfr = (genes) => find(run({ ...fullTissueReport, lung_cell_type: 'adenocarcinoma', lung_setting: 'not_operable', lung_genes_reported: genes }), 'LUNG-EGFR-STAGE-3').verdict
    expect(egfr(['EGFR'])).toBe('DONE')
    expect(egfr(['ALK'])).toBe('REPEAT')
  })
})

describe('before or after surgery', () => {
  const both = (fields) => ['LUNG-GENES-SURGERY', 'LUNG-PDL1-SURGERY'].map((id) => find(run({ ...operable, ...fields }), id).verdict)

  it('stage IA is not asked for these tests', () => expect(both({ lung_stage: 'IA' })).toEqual(['NOT_NEEDED', 'NOT_NEEDED']))
  it.each(['IB', 'II', 'IIIA', 'IIIB'])('stage %s is', (stage) => expect(both({ lung_stage: stage })).toEqual(['MISSING', 'MISSING']))
  it('nothing is asked once drug treatment is ruled out', () => expect(both({ lung_drug_plan: 'ruled_out' })).toEqual(['NOT_NEEDED', 'NOT_NEEDED']))
  it('a report without RET is unfinished', () => {
    const finding = find(run({ ...operable, ...fullTissueReport, lung_genes_reported: ['EGFR', 'ALK'] }), 'LUNG-GENES-SURGERY')
    expect(finding.verdict).toBe('REPEAT')
    expect(finding.reason).toContain('RET')
  })
})

describe('squamous and non-squamous are handled apart', () => {
  it('squamous rows say that the guidelines differ', () => {
    const session = run({ ...progressed, lung_cell_type: 'squamous', lung_gene_test: 'not_done' })
    expect(find(session, 'LUNG-PANEL')).toBeUndefined()
    expect(find(session, 'LUNG-PANEL-SQUAMOUS').note).toContain('NCCN case by case')
    expect(find(session, 'LUNG-HER2-PROTEIN-SQUAMOUS').note).toContain('NCCN case by case')
  })
  it('MET protein is for non-squamous only', () =>
    expect(find(run({ ...progressed, lung_cell_type: 'squamous' }), 'LUNG-MET-PROTEIN')).toBeUndefined())
  it('PD-L1 is for both', () => {
    for (const type of ['adenocarcinoma', 'squamous', 'other_non_small_cell']) {
      expect(find(run({ ...starting, lung_cell_type: type, lung_pdl1: 'not_done' }), 'LUNG-PDL1').verdict).toBe('MISSING')
    }
  })
})

describe('once the cancer has progressed', () => {
  it('the protein tests wait until then', () => {
    for (const fields of [starting, { ...starting, lung_treatment_status: 'on_treatment' }]) {
      expect(run(fields).findings.some((f) => f.row_id.includes('PROTEIN'))).toBe(false)
    }
  })
  it('both protein tests apply after a targeted drug too', () => {
    const session = run({ ...afterTargeted, lung_gene_found: 'ALK' })
    expect(find(session, 'LUNG-MET-PROTEIN').verdict).toBe('MISSING')
    expect(find(session, 'LUNG-HER2-PROTEIN').verdict).toBe('MISSING')
  })
  it('MET protein is not asked for with an EGFR change', () => expect(find(run(afterTargeted), 'LUNG-MET-PROTEIN').verdict).toBe('NOT_NEEDED'))
  it('an unknown gene result never rules MET protein in or out', () =>
    expect(find(run({ ...afterTargeted, lung_gene_found: 'unknown' }), 'LUNG-MET-PROTEIN').verdict).toBe('CANT_TELL'))
  it.each([
    [{ lung_gene_retest: 'mutation_found' }, 'DONE'],
    [{ lung_gene_retest: 'no_mutation', lung_retest_sample: 'tissue' }, 'DONE'],
    [{ lung_gene_retest: 'no_mutation', lung_retest_sample: 'blood' }, 'REPEAT'],
    [{ lung_gene_retest: 'no_mutation' }, 'CANT_TELL'],
  ])('repeat gene test %o gives %s', (fields, verdict) => expect(find(run({ ...afterTargeted, ...fields }), 'LUNG-GENES-AGAIN').verdict).toBe(verdict))
  it('PD-L1 is asked for only if immunotherapy was never given', () => {
    const pdl1 = (last) => find(run({ ...progressed, lung_last_treatment: last, lung_pdl1: 'not_done' }), 'LUNG-PDL1').verdict
    expect(pdl1('chemotherapy_only')).toBe('MISSING')
    expect(pdl1('with_immunotherapy')).toBe('NOT_NEEDED')
  })
})

describe('the record', () => {
  it('the ticked genes survive saving and loading', () => {
    const store = new Map()
    const storage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) ?? null }
    const patient = createExamplePatient('lung-two-genes', today)
    savePatient(patient, storage)
    expect(createPatient(loadPatient(storage)).lung_genes_reported).toEqual(['EGFR', 'ALK'])
  })
  it('the gene list is asked for only when the report found nothing', () => {
    const shown = (fields) => visibleFieldKeys(createPatient({ cancer: 'lung', diagnosis_confirmed: true, ...starting, ...fields })).has('lung_genes_reported')
    expect(shown({})).toBe(true)
    expect(shown({ lung_gene_found: 'EGFR' })).toBe(false)
    expect(shown({ lung_gene_test: 'not_done' })).toBe(false)
  })
  it('an old stage is not shown once the cancer is metastatic', () => {
    const facts = run({ ...starting, lung_stage: 'II' }).patient_summary.facts.map((fact) => fact.key)
    expect(facts).not.toContain('lung_stage')
  })
})
