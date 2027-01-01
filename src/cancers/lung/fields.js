// Questions that only make sense for lung cancer. Every name starts with lung_, so an answer
// given for another cancer can never be read here.

// Every test on file is recorded the same way. 'not_done' is an answer; unknown is not.
const TEST_STATES = ['not_done', 'ordered', 'on_file', 'failed']
const SAMPLES = ['tissue', 'blood', 'both']
const SAMPLE_LABELS = { both: 'Tissue and blood' }

// The ten genes NCCN and ASCO list for metastatic non-small cell lung cancer.
export const DRIVER_GENES = ['EGFR', 'ALK', 'ROS1', 'BRAF', 'KRAS', 'NTRK', 'MET', 'RET', 'ERBB2', 'NRG1']
export const GENE_LABEL = { MET: 'MET exon 14', ERBB2: 'HER2 (ERBB2)' }

export const LUNG_FIELDS = [
  // Pathology
  { key: 'lung_cell_type', group: 'pathology', label: 'Cell type', type: 'enum',
    options: ['adenocarcinoma', 'squamous', 'other_non_small_cell', 'small_cell'],
    labels: { adenocarcinoma: 'Adenocarcinoma', squamous: 'Squamous', other_non_small_cell: 'Large cell or other non-small cell', small_cell: 'Small cell' } },

  // Where the patient is now
  { key: 'lung_setting', group: 'setting', label: 'Where is the cancer now?', type: 'enum',
    options: ['operable', 'not_operable', 'metastatic'],
    labels: { operable: 'Can be removed by surgery', not_operable: 'Stage III, cannot be removed', metastatic: 'Metastatic' } },
  { key: 'lung_stage', group: 'setting', label: 'Stage', type: 'enum', options: ['IA', 'IB', 'II', 'IIIA', 'IIIB'] },

  // Treatment
  { key: 'lung_drug_plan', group: 'treatment', label: 'Drug treatment before or after surgery', type: 'enum',
    options: ['open', 'ruled_out'], labels: { open: 'Still possible' } },
  { key: 'lung_treatment_status', group: 'treatment', label: 'Treatment for metastatic cancer', type: 'enum',
    options: ['not_started', 'on_treatment', 'progressed'], labels: { on_treatment: 'On treatment, scans stable' } },
  { key: 'lung_last_treatment', group: 'treatment', label: 'Treatment the cancer progressed on', type: 'enum',
    options: ['targeted', 'with_immunotherapy', 'chemotherapy_only'],
    labels: { targeted: 'Targeted drug', with_immunotherapy: 'Immunotherapy, with or without chemotherapy', chemotherapy_only: 'Chemotherapy only' } },

  // Tests on file
  { key: 'lung_gene_test', group: 'results', label: 'Gene test', type: 'enum', options: TEST_STATES },
  { key: 'lung_gene_found', group: 'results', label: 'Gene change found', type: 'enum',
    options: ['none', ...DRIVER_GENES], labels: { none: 'Nothing found', ...GENE_LABEL } },
  { key: 'lung_genes_reported', group: 'results', label: 'Genes the report covers', type: 'list', options: DRIVER_GENES, labels: GENE_LABEL },
  { key: 'lung_gene_sample', group: 'results', label: 'Sample used for the gene test', type: 'enum', options: SAMPLES, labels: SAMPLE_LABELS },
  { key: 'lung_pdl1', group: 'results', label: 'PD-L1', type: 'enum', options: TEST_STATES },
  { key: 'lung_gene_retest', group: 'results', label: 'Gene test repeated since it progressed', type: 'enum',
    options: ['not_done', 'ordered', 'no_mutation', 'mutation_found', 'failed'],
    labels: { no_mutation: 'Result: no new change', mutation_found: 'Result: new change found' } },
  { key: 'lung_retest_sample', group: 'results', label: 'Sample used for the repeat', type: 'enum', options: SAMPLES, labels: SAMPLE_LABELS },
  { key: 'lung_new_biopsy', group: 'results', label: 'New biopsy since it progressed', type: 'enum', options: TEST_STATES },
  { key: 'lung_met_protein', group: 'results', label: 'MET protein', type: 'enum', options: TEST_STATES },
  { key: 'lung_her2_protein', group: 'results', label: 'HER2 protein', type: 'enum', options: TEST_STATES },
]
