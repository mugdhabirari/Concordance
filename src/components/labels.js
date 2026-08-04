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
  '1_to_3': '1–3 nodes',
  '4_plus': '4+ nodes',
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
  // sex
  female: 'Female',
  male: 'Male',
  // margin
  'n/a': 'N/A',
}

export function optionLabel(value) {
  return OPTION_LABELS[value] || String(value)
}

// Display a decision status token.
export const STATUS_LABEL = {
  PENDING: 'Confirmed pending',
  POTENTIALLY_PENDING: 'Potentially pending',
  NEEDS_INFORMATION: 'Needs information',
  RESOLVED: 'Resolved',
  NOT_APPLICABLE: 'Not applicable',
  INDETERMINATE: 'Indeterminate',
  CLOSED_BY_UTILITY: 'Closed — decision not open',
  OUTSIDE_SCOPE: 'Outside current scope',
}

export const ELIGIBILITY_LABEL = {
  ELIGIBLE: 'Eligible',
  NOT_ELIGIBLE: 'Not eligible',
  INDETERMINATE: 'Indeterminate',
  NOT_IMPLEMENTED: 'Detailed guidance not implemented',
}

export const FIT_LABEL = {
  recommended: 'Recommended',
  not_recommended: 'Not recommended',
  inconclusive: 'Inconclusive',
  option_if_intermediate_risk: 'Option if intermediate risk',
  not_addressed: 'Not addressed',
  not_applicable: 'Not applicable',
  indeterminate: 'Indeterminate',
}
