// The lung cancer test table, for non-small cell lung cancer. All the lung medicine is here
// and in tree.js.
//
// One row per test and moment. A row is allowed in only if the FDA lists the test as a
// companion diagnostic, or a guideline body (ASCO, NCCN, ESMO) recommends it for a lung
// cancer decision. Every row id has a matching rule in files/evidence/rules.json that links
// it to claims and sources.
//
// What is different from breast: a gene report counts only for the genes it covers, so one
// report can be on file and still be unfinished.

import { isUnknown } from '../../data/unknown.js'
import { no, unsure, yes, yesWith } from '../../engine/conditions.js'
import { DRIVER_GENES, GENE_LABEL } from './fields.js'

export const SITUATION = Object.freeze({
  OPERABLE: 'OPERABLE',
  NOT_OPERABLE: 'NOT_OPERABLE',
  STARTING_TREATMENT: 'STARTING_TREATMENT',
  ON_TREATMENT: 'ON_TREATMENT',
  AFTER_TARGETED: 'AFTER_TARGETED',
  AFTER_OTHER: 'AFTER_OTHER',
})

const S = SITUATION
const NON_SQUAMOUS = 'NON_SQUAMOUS'
const SQUAMOUS = 'SQUAMOUS'
const PROGRESSED = [S.AFTER_TARGETED, S.AFTER_OTHER]

const geneName = (gene) => GENE_LABEL[gene] || gene
const listed = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0])

// ── Who each test is for ─────────────────────────────────────────────────────
function stageForDrugs(p) {
  if (isUnknown(p.lung_stage)) return unsure('stage')
  return p.lung_stage === 'IA' ? no('Stage IA. NCCN asks for these results from stage IB.') : yes
}

// Stated by the clinician, never worked out.
function drugsStillPossible(p) {
  if (isUnknown(p.lung_drug_plan)) return unsure('whether drug treatment before or after surgery is still possible')
  return p.lung_drug_plan === 'ruled_out'
    ? no('Drug treatment before or after surgery has been ruled out, so the result would not change the plan.')
    : yes
}

function immunotherapyNotGivenYet(p, { situation }) {
  return situation === S.AFTER_OTHER && p.lung_last_treatment === 'with_immunotherapy'
    ? no('Immunotherapy has already been given.')
    : yes
}

function withoutEgfrChange(p) {
  if (isUnknown(p.lung_gene_test)) return unsure('whether gene testing has been done')
  if (p.lung_gene_test !== 'on_file') return yes
  if (isUnknown(p.lung_gene_found)) return unsure('which gene change was found, if any')
  return p.lung_gene_found === 'EGFR'
    ? no('The trial behind this drug took only patients without an EGFR change.')
    : yes
}

// ── When a gene report on file answers the question ──────────────────────────
function backedByTissue(sample) {
  if (isUnknown(sample)) return unsure('whether the gene test used tissue or blood')
  return sample === 'blood' ? no('Nothing found in blood. A negative blood result should be confirmed on tissue.') : yes
}

// Once one gene change is found the rest are not chased. That is a design choice: in a study
// of 733 tumours, 24 of the 466 with a change had two (Kris 2014). No guideline read says it.
const covers = (wanted) => (result, p) => {
  if (isUnknown(p.lung_gene_found)) return unsure('which gene change was found, if any')
  if (p.lung_gene_found !== 'none') return yesWith(`Result on file: ${geneName(p.lung_gene_found)} change found.`)
  const reported = p.lung_genes_reported
  if (!Array.isArray(reported) || reported.length === 0) return unsure('which genes the report covers')
  const left = wanted.filter((gene) => !reported.includes(gene))
  if (left.length > 0) return no(`Nothing found so far, but the report does not cover ${listed(left.map(geneName))}.`)
  return backedByTissue(p.lung_gene_sample)
}

// ── The table ────────────────────────────────────────────────────────────────
// The parts of a row are described in ../breast/testTable.js.
const GENE_REPORT = ['lung_gene_found', 'lung_genes_reported', 'lung_gene_sample']
const PANEL = {
  test: 'Ten-gene panel',
  when: [S.STARTING_TREATMENT, S.ON_TREATMENT, S.AFTER_OTHER],
  field: 'lung_gene_test',
  asks: GENE_REPORT,
  sample: 'Tumour tissue, blood, or both. DNA and RNA',
  decides: 'which targeted drug is an option, and whether immunotherapy is likely to work',
  stillCounts: covers(DRIVER_GENES),
}
const HER2_PROTEIN = {
  test: 'HER2 protein',
  when: PROGRESSED,
  field: 'lung_her2_protein',
  sample: 'Tumour tissue',
  decides: 'whether trastuzumab deruxtecan is an option',
}

export const TEST_TABLE = [
  {
    id: 'LUNG-GENES-SURGERY',
    test: 'EGFR, ALK and RET',
    when: [S.OPERABLE],
    types: 'any',
    field: 'lung_gene_test',
    asks: ['lung_stage', 'lung_drug_plan', ...GENE_REPORT],
    sample: 'Tumour tissue. Blood does not replace it at this stage',
    decides: 'which drugs are an option before or after surgery',
    who: stageForDrugs,
    open: drugsStillPossible,
    stillCounts: covers(['EGFR', 'ALK', 'RET']),
  },
  {
    id: 'LUNG-PDL1-SURGERY',
    test: 'PD-L1',
    when: [S.OPERABLE],
    types: 'any',
    field: 'lung_pdl1',
    asks: ['lung_stage', 'lung_drug_plan'],
    sample: 'Tumour tissue',
    decides: 'whether immunotherapy is an option around surgery',
    who: stageForDrugs,
    open: drugsStillPossible,
  },
  {
    id: 'LUNG-EGFR-STAGE-3',
    test: 'EGFR',
    when: [S.NOT_OPERABLE],
    types: 'any',
    field: 'lung_gene_test',
    asks: GENE_REPORT,
    sample: 'Tumour tissue. Blood does not replace it at this stage',
    decides: 'between osimertinib and durvalumab after chemoradiation',
    stillCounts: covers(['EGFR']),
  },
  { id: 'LUNG-PANEL', types: [NON_SQUAMOUS], ...PANEL },
  { id: 'LUNG-PANEL-SQUAMOUS', types: [SQUAMOUS], note: 'squamous: ASCO tests all, NCCN case by case', ...PANEL },
  {
    id: 'LUNG-PDL1',
    test: 'PD-L1',
    when: [S.STARTING_TREATMENT, S.AFTER_OTHER],
    types: 'any',
    field: 'lung_pdl1',
    sample: 'Tumour tissue',
    decides: 'whether immunotherapy is an option, alone or with chemotherapy',
    open: immunotherapyNotGivenYet,
  },
  {
    id: 'LUNG-GENES-AGAIN',
    test: 'Gene test again',
    note: 'since the cancer progressed',
    when: [S.AFTER_TARGETED],
    types: 'any',
    field: 'lung_gene_retest',
    asks: ['lung_retest_sample'],
    sample: 'New tumour tissue, blood, or both',
    decides: 'which drug may overcome the resistance',
    resultDetails: (p) => ({ sample: p.lung_retest_sample }),
    stillCounts: (result) => (result.value === 'mutation_found' ? yes : backedByTissue(result.sample)),
  },
  {
    id: 'LUNG-NEW-BIOPSY',
    test: 'New biopsy',
    note: 'to check for a change to small cell',
    when: [S.AFTER_TARGETED],
    types: 'any',
    field: 'lung_new_biopsy',
    sample: 'New tumour tissue, when it can be taken. Blood cannot show this',
    decides: 'whether the cancer now needs small cell treatment',
  },
  {
    id: 'LUNG-MET-PROTEIN',
    test: 'MET protein',
    when: PROGRESSED,
    types: [NON_SQUAMOUS],
    field: 'lung_met_protein',
    asks: ['lung_gene_test', 'lung_gene_found'],
    sample: 'Tumour tissue',
    decides: 'whether telisotuzumab vedotin is an option',
    who: withoutEgfrChange,
  },
  { id: 'LUNG-HER2-PROTEIN', types: [NON_SQUAMOUS], ...HER2_PROTEIN },
  { id: 'LUNG-HER2-PROTEIN-SQUAMOUS', types: [SQUAMOUS], note: 'squamous: NCCN case by case', ...HER2_PROTEIN },
]

// Shown with the reason, never suggested.
export const NOT_YET_RECOMMENDED = [
  {
    id: 'LUNG-MRD',
    test: 'Blood test for leftover cancer (MRD)',
    when: [S.OPERABLE, S.NOT_OPERABLE],
    why: 'NCCN does not recommend testing for tumour DNA in blood in stage I to III lung cancer.',
  },
]
