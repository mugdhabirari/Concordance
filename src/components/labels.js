// Per-option display text. The field catalog carries the raw enum tokens; this
// file carries their human presentation (the schema doesn't hold presentation
// detail). Falls back to the raw token when no label is defined.

export const OPTION_LABELS = {
  // menopausal
  pre: 'Pre-menopausal',
  post: 'Post-menopausal',
  // family history
  none: 'None',
  limited: 'Limited',
  significant: 'Significant',
  // receptors
  positive: 'Positive',
  negative: 'Negative',
  low: 'Low',
  ultralow: 'Ultralow',
  // her2 ish
  amplified: 'Amplified',
  not_amplified: 'Not amplified',
  not_done: 'Not done',
  // node status
  micrometastasis: 'Micrometastasis',
  '1_to_3': '1–3 positive',
  '4_plus': '4 or more positive',
  // setting
  early_operable: 'Early / operable',
  locally_advanced: 'Locally advanced',
  metastatic: 'Metastatic',
  // specimen
  core_biopsy: 'Core biopsy',
  surgical_excision: 'Surgical excision',
  fna_cytology: 'FNA cytology',
  // tissue adequacy
  adequate: 'Adequate',
  exhausted: 'Exhausted',
  // histology
  IDC: 'IDC',
  ILC: 'ILC',
  other: 'Other',
  // results — recurrence assay ordered
  oncotype_dx: 'Oncotype DX',
  prosigna: 'Prosigna',
  mammaprint: 'MammaPrint',
  endopredict: 'EndoPredict',
  bci: 'Breast Cancer Index',
  // germline
  brca_only: 'BRCA only',
  panel: 'Panel',
  // somatic ngs
  tissue: 'Tissue',
  ctdna: 'ctDNA',
  both: 'Both',
  // endocrine agent
  AI: 'Aromatase inhibitor',
  SERD: 'SERD',
  tamoxifen: 'Tamoxifen',
  // clinician-assessed chemotherapy feasibility
  feasible: 'Feasible',
  not_feasible: 'Not feasible',
  uncertain: 'Uncertain',
  // state of a test
  ordered: 'Ordered',
  on_file: 'Result on file',
  failed: 'Sample failed',
  no_mutation: 'Result: no mutation',
  mutation_found: 'Result: mutation found',
  blood: 'Blood',
  // chemotherapy decision
  open: 'Still being decided',
  given: 'Already given or decided',
  ruled_out: 'Ruled out',
  // metastatic treatment
  not_started: 'Not started',
  on_first_treatment: 'On first treatment, scans stable',
  progressed: 'Cancer has progressed',
  // sex
  female: 'Female',
  male: 'Male',
  // margin
  'n/a': 'N/A',
}

// A field's own labels win, because the same stored value can read differently by cancer.
export function optionLabel(value, field) {
  return field?.labels?.[value] || OPTION_LABELS[value] || String(value)
}

export const VERDICT_LABEL = {
  MISSING: 'Missing',
  REPEAT: 'Repeat or finish',
  CANT_TELL: 'Can’t tell yet',
  WAITING: 'Waiting for a result',
  DONE: 'Done',
  NOT_NEEDED: 'Not needed for this patient',
  NOT_COVERED: 'Not covered yet',
  NOT_YET_RECOMMENDED: 'Not yet recommended',
}

// A guideline's position on one recurrence test, for this patient.
export const POSITION_LABEL = {
  recommended: 'May be used',
  option: 'An option',
  option_if_intermediate_risk: 'An option if risk is intermediate',
  not_recommended: 'Not recommended',
  inconclusive: 'Evidence inconclusive',
  not_addressed: 'No position recorded',
  indeterminate: 'Needs menopausal status',
}
