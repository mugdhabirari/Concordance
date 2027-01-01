// Invented lung cancer patients for trying the app. Not clinical rules and not real people.

import { DRIVER_GENES } from './fields.js'

const example = (id, label, fields) => ({ id, label, build: () => ({ diagnosis_confirmed: true, ...fields }) })

const metastatic = { lung_cell_type: 'adenocarcinoma', lung_setting: 'metastatic' }

export const LUNG_EXAMPLES = [
  example('lung-two-genes', 'Metastatic, only EGFR and ALK tested', {
    ...metastatic, patient_name: 'Example L1', mrn: '1001', age: 64, lung_treatment_status: 'not_started',
    lung_gene_test: 'on_file', lung_gene_found: 'none', lung_genes_reported: ['EGFR', 'ALK'], lung_gene_sample: 'tissue', lung_pdl1: 'on_file',
  }),
  example('lung-blood-negative', 'Metastatic, nothing found in blood', {
    ...metastatic, patient_name: 'Example L2', mrn: '1002', age: 58, lung_treatment_status: 'not_started',
    lung_gene_test: 'on_file', lung_gene_found: 'none', lung_genes_reported: [...DRIVER_GENES], lung_gene_sample: 'blood', lung_pdl1: 'not_done',
  }),
  example('lung-egfr-progressed', 'EGFR, progressed on osimertinib', {
    ...metastatic, patient_name: 'Example L3', mrn: '1003', age: 61, lung_treatment_status: 'progressed', lung_last_treatment: 'targeted',
    lung_gene_test: 'on_file', lung_gene_found: 'EGFR', lung_gene_retest: 'not_done', lung_new_biopsy: 'not_done',
    lung_met_protein: 'not_done', lung_her2_protein: 'not_done',
  }),
  example('lung-before-surgery', 'Stage II, before surgery', {
    patient_name: 'Example L4', mrn: '1004', age: 70, lung_cell_type: 'squamous', lung_setting: 'operable', lung_stage: 'II',
    lung_drug_plan: 'open', lung_gene_test: 'not_done', lung_pdl1: 'ordered',
  }),
  example('lung-after-chemo-immuno', 'KRAS, progressed on immunotherapy', {
    ...metastatic, patient_name: 'Example L5', mrn: '1005', age: 67, lung_treatment_status: 'progressed', lung_last_treatment: 'with_immunotherapy',
    lung_gene_test: 'on_file', lung_gene_found: 'KRAS', lung_pdl1: 'on_file', lung_met_protein: 'not_done', lung_her2_protein: 'not_done',
  }),
]
