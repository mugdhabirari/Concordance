// Patient data model — spec §2 (2.1–2.8).
//
// This module is pure data + construction. It contains NO clinical decision
// logic (that lives in src/engine). It defines:
//   1. UNKNOWN — the first-class "not answered" value for every field.
//   2. FIELD_CATALOG — a typed description of every field the app can hold,
//      grouped and ordered per spec §2, used by both the engine (to detect
//      unknowns for G-1) and the intake UI (T7).
//   3. createPatient() — a factory producing a patient object whose every
//      non-identity field is UNKNOWN by default (brief T7: no pre-selected
//      defaults; every value is explicitly chosen or explicitly unknown).
//   4. deriveSubtype() — the §2.8 derivation. subtype is NEVER an input.

import { normalizeClinicalHistory } from './clinicalHistory.js'

// A single sentinel for "not answered". Matches the spec's `unknown` enum token
// so KB/enum comparisons and the missing-data check use the same value.
export const UNKNOWN = 'unknown'

// Field groups in intake order (spec §2 / brief T7). `administrative` is §2.7,
// advisory-only and excluded from the primary intake flow.
export const GROUPS = [
  { id: 'identity', label: 'Identity', note: 'Display only — never used in logic (§2.1).' },
  { id: 'demographics', label: 'Demographics & history', note: '§2.2' },
  { id: 'pathology', label: 'Pathology', note: 'From the pathology report (§2.3).' },
  { id: 'setting', label: 'Disease setting', note: '§2.4' },
  { id: 'treatment', label: 'Treatment history', note: '§2.5' },
  { id: 'results', label: 'Existing results', note: 'The omission-detection layer (§2.6).' },
  { id: 'administrative', label: 'Administrative', note: 'Advisory only (§2.7).' },
]

// type: 'enum' | 'boolean' | 'integer' | 'decimal' | 'date' | 'text' | 'list'
// options: for enums, the selectable values (excluding UNKNOWN, which is always
//          offered separately by the UI).
// req: true  -> [req] in spec (blocks >=1 decision if unknown)
// reqFor: e.g. ['D1'] -> [req for D1]
// displayOnly: identity fields, never read by any rule.
export const FIELD_CATALOG = [
  // 2.1 Identity — display only
  { key: 'patient_name', group: 'identity', label: 'Patient name', type: 'text', displayOnly: true },
  { key: 'mrn', group: 'identity', label: 'MRN', type: 'text', displayOnly: true },
  { key: 'date_of_birth', group: 'identity', label: 'Date of birth', type: 'date', displayOnly: true },
  { key: 'sex', group: 'identity', label: 'Sex', type: 'enum', options: ['female', 'male'], feeds: 'D2 trigger (sex == male)' },
  { key: 'ordering_physician', group: 'identity', label: 'Ordering physician', type: 'text', displayOnly: true },
  { key: 'institution', group: 'identity', label: 'Institution', type: 'text', displayOnly: true },

  // 2.2 Demographics & history
  { key: 'age', group: 'demographics', label: 'Age', type: 'integer', req: true, feeds: 'D1 utility, D2 risk, ASCO age rules' },
  { key: 'menopausal_status', group: 'demographics', label: 'Menopausal status', type: 'enum', options: ['pre', 'post'], req: true, feeds: 'D1 fit, Prosigna gate' },
  { key: 'family_history_breast_ovarian', group: 'demographics', label: 'Family history (breast/ovarian)', type: 'enum', options: ['none', 'limited', 'significant'], feeds: 'D2 trigger' },
  { key: 'ancestry_high_risk_founder', group: 'demographics', label: 'High-risk founder ancestry', type: 'boolean', feeds: 'D2 trigger — ask only if D2 pending' },
  { key: 'personal_history_prior_breast_ca', group: 'demographics', label: 'Prior personal breast cancer', type: 'boolean', feeds: 'D1 exclusion, D2 trigger' },
  { key: 'ecog_performance_status', group: 'demographics', label: 'ECOG performance status', type: 'enum', options: ['0', '1', '2', '3', '4'], feeds: 'R-0 chemo candidacy (D1/D4/D7)' },
  { key: 'significant_comorbidity', group: 'demographics', label: 'Significant comorbidity', type: 'boolean', feeds: 'R-0 chemo candidacy' },
  { key: 'patient_declines_chemotherapy', group: 'demographics', label: 'Patient declines chemotherapy', type: 'boolean', feeds: 'R-0 hard stop for D1' },

  // 2.3 Pathology
  { key: 'diagnosis_confirmed', group: 'pathology', label: 'Diagnosis confirmed', type: 'boolean', req: true, feeds: 'G-2 — all decisions' },
  { key: 'histology', group: 'pathology', label: 'Histology', type: 'enum', options: ['IDC', 'ILC', 'other'], feeds: 'context' },
  { key: 'invasive', group: 'pathology', label: 'Invasive', type: 'boolean', req: true, feeds: 'D1 gate (DCIS excluded)' },
  { key: 'histologic_grade', group: 'pathology', label: 'Histologic grade', type: 'enum', options: ['1', '2', '3'], reqFor: ['D1'], feeds: 'R-0, Oncotype size exception' },
  { key: 'tumor_size_cm', group: 'pathology', label: 'Tumor size (cm)', type: 'decimal', reqFor: ['D1'], feeds: 'R-0, MammaPrint label, Oncotype exception' },
  { key: 'er_status', group: 'pathology', label: 'ER status', type: 'enum', options: ['positive', 'negative'], req: true, feeds: 'subtype derivation' },
  { key: 'pr_status', group: 'pathology', label: 'PR status', type: 'enum', options: ['positive', 'negative'], feeds: 'subtype derivation (recorded)' },
  { key: 'her2_status', group: 'pathology', label: 'HER2 status', type: 'enum', options: ['positive', 'negative', 'low', 'ultralow'], req: true, feeds: 'subtype, D3' },
  { key: 'her2_ihc_score', group: 'pathology', label: 'HER2 IHC score', type: 'enum', options: ['0', '1+', '2+', '3+'], feeds: 'D3 — distinguish low/ultralow' },
  { key: 'her2_ish_result', group: 'pathology', label: 'HER2 ISH result', type: 'enum', options: ['amplified', 'not_amplified', 'not_done'], feeds: 'D3' },
  { key: 'node_status', group: 'pathology', label: 'Node status', type: 'enum', options: ['negative', 'micrometastasis', '1_to_3', '4_plus'], req: true, feeds: 'R-0, D1 gates and fit' },
  { key: 'ki67_percent', group: 'pathology', label: 'Ki-67 (%)', type: 'integer', feeds: 'R-0 supporting signal' },
  { key: 'lvi', group: 'pathology', label: 'Lymphovascular invasion', type: 'boolean', feeds: 'R-0 supporting signal' },
  { key: 'margin_status', group: 'pathology', label: 'Margin status', type: 'enum', options: ['negative', 'positive', 'n/a'], feeds: 'context' },
  { key: 'specimen_type', group: 'pathology', label: 'Specimen type', type: 'enum', options: ['core_biopsy', 'surgical_excision', 'fna_cytology'], feeds: 'tissue adequacy' },
  { key: 'specimen_date', group: 'pathology', label: 'Specimen date', type: 'date', feeds: 'staleness detection' },
  { key: 'archival_block_available', group: 'pathology', label: 'Archival block available', type: 'boolean', feeds: 'tissue stewardship' },
  { key: 'tissue_adequacy', group: 'pathology', label: 'Tissue adequacy', type: 'enum', options: ['adequate', 'limited', 'exhausted'], feeds: 'G-3 modality selection' },

  // 2.4 Disease setting
  { key: 'setting', group: 'setting', label: 'Disease setting', type: 'enum', options: ['early_operable', 'locally_advanced', 'metastatic'], req: true, feeds: 'decision routing' },
  { key: 'clinical_stage', group: 'setting', label: 'Clinical stage', type: 'enum', options: ['I', 'II', 'III', 'IV'], feeds: 'context — must tolerate unknown' },
  { key: 'metastatic_sites', group: 'setting', label: 'Metastatic sites', type: 'list', feeds: 'D4 biopsy feasibility' },
  { key: 'date_of_metastatic_diagnosis', group: 'setting', label: 'Date of metastatic diagnosis', type: 'date', feeds: 'timing' },

  // 2.5 Treatment history
  { key: 'treatment_naive', group: 'treatment', label: 'Treatment-naive', type: 'boolean', req: true, feeds: 'D1 gate' },
  { key: 'prior_neoadjuvant_therapy', group: 'treatment', label: 'Prior neoadjuvant therapy', type: 'boolean', feeds: 'D1 exclusion' },
  { key: 'prior_adjuvant_chemotherapy', group: 'treatment', label: 'Prior adjuvant chemotherapy', type: 'boolean', feeds: 'D1 exclusion' },
  { key: 'completed_5yr_endocrine', group: 'treatment', label: 'Completed ~5yr endocrine therapy', type: 'boolean', feeds: 'BCI inverse gate (E1-7)' },
  { key: 'current_line_of_therapy', group: 'treatment', label: 'Current line of therapy', type: 'integer', feeds: 'D5, D7' },
  { key: 'progressing_on_endocrine_therapy', group: 'treatment', label: 'Progressing on endocrine therapy', type: 'boolean', feeds: 'D5 trigger' },
  { key: 'prior_endocrine_agent', group: 'treatment', label: 'Prior endocrine agent', type: 'enum', options: ['AI', 'SERD', 'tamoxifen', 'none'], feeds: 'D5 context' },
  { key: 'prior_adc_exposure', group: 'treatment', label: 'Prior ADC exposure', type: 'boolean', feeds: 'D3 relevance (R-0)' },
  { key: 'chemotherapy_already_indicated', group: 'treatment', label: 'Chemotherapy already indicated', type: 'boolean', feeds: 'R-0' },
  { key: 'chemotherapy_feasibility', group: 'treatment', label: 'Has the treating clinician determined whether chemotherapy is feasible?', type: 'enum', options: ['feasible', 'not_feasible', 'uncertain'], unknownLabel: 'Not assessed / unknown', feeds: 'D1 R-0 clinician assertion; never derived' },
  { key: 'surgery_planned', group: 'treatment', label: 'Surgery planned', type: 'boolean', feeds: 'D2 timing urgency' },
  { key: 'treatment_start_target_date', group: 'treatment', label: 'Treatment start target date', type: 'date', feeds: 'G-7 timing feasibility' },

  // 2.6 Existing results — omission-detection layer
  { key: 'recurrence_assay_ordered', group: 'results', label: 'Recurrence assay ordered', type: 'enum', options: ['none', 'oncotype_dx', 'prosigna', 'mammaprint', 'endopredict', 'bci'], feeds: 'D1 resolved?' },
  { key: 'germline_testing_done', group: 'results', label: 'Germline testing done', type: 'enum', options: ['none', 'brca_only', 'panel'], feeds: 'D2 resolved?' },
  { key: 'somatic_ngs_done', group: 'results', label: 'Somatic NGS done', type: 'enum', options: ['none', 'tissue', 'ctdna', 'both'], feeds: 'D4, D7 resolved?' },
  { key: 'somatic_ngs_date', group: 'results', label: 'Somatic NGS date', type: 'date', feeds: 'staleness for re-test (G-8)' },
  { key: 'pdl1_done', group: 'results', label: 'PD-L1 done', type: 'boolean', feeds: 'D6 resolved?' },
  { key: 'esr1_tested_this_progression', group: 'results', label: 'ESR1 tested this progression', type: 'boolean', feeds: 'D5 — per-progression, not once-ever' },
  { key: 'her2_reassessed_for_low', group: 'results', label: 'HER2 reassessed for low/ultralow', type: 'boolean', feeds: 'D3 — the stale-result trap' },

  // 2.7 Administrative — advisory only
  { key: 'payer', group: 'administrative', label: 'Payer', type: 'text', feeds: 'advisory (§7)' },
  { key: 'institution_formulary_preference', group: 'administrative', label: 'Formulary preference', type: 'text', feeds: 'advisory (§7)' },
  { key: 'send_out_capability', group: 'administrative', label: 'Send-out capability', type: 'boolean', feeds: 'advisory (§7)' },
]

// Fast lookup by key.
export const FIELD_BY_KEY = Object.fromEntries(FIELD_CATALOG.map((f) => [f.key, f]))

// Identity/display fields default to '' (empty). Every other field defaults to
// UNKNOWN — a first-class value, never a silent default (spec G-1, brief T7).
export function createPatient(overrides = {}) {
  const patient = {}
  for (const field of FIELD_CATALOG) {
    patient[field.key] = field.displayOnly && field.type !== 'enum' ? '' : UNKNOWN
  }
  const merged = { ...patient, ...(overrides || {}) }
  // Normalize legacy/saved objects that omit fields or carry null/undefined.
  // Clinical values never default to false or a favorable value.
  for (const field of FIELD_CATALOG) {
    if (field.displayOnly && field.type !== 'enum') {
      if (merged[field.key] === undefined || merged[field.key] === null) merged[field.key] = ''
    } else if (isUnknown(merged[field.key])) {
      merged[field.key] = UNKNOWN
    }
  }
  return { ...merged, ...normalizeClinicalHistory(merged) }
}

// Normalize an arbitrary persisted/constructed patient object against the active catalog.
export function normalizePatient(patient = {}) {
  return createPatient(patient)
}

// True if a field currently holds no answer.
export function isUnknown(value) {
  return value === UNKNOWN || value === undefined || value === null || value === ''
}

// Derived subtype — spec §2.8. NEVER asked; always computed from receptor fields.
// Returns one of: 'HER2_POSITIVE' | 'HR_POS_HER2_NEG' | 'TNBC' | 'INDETERMINATE'.
// If any receptor input needed for the matched branch is unknown, returns
// INDETERMINATE — the model never infers a subtype from partial receptors.
export function deriveSubtype(patient) {
  const er = patient.er_status
  const pr = patient.pr_status
  const her2 = patient.her2_status

  if (her2 === 'positive') return 'HER2_POSITIVE'

  const her2NegSpectrum = her2 === 'negative' || her2 === 'low' || her2 === 'ultralow'

  // Beyond this point HER2 must be a resolved HER2- spectrum value.
  if (!her2NegSpectrum) return 'INDETERMINATE'

  // ER unknown -> cannot place on HR axis.
  if (isUnknown(er)) return 'INDETERMINATE'

  const hrPos = er === 'positive' || pr === 'positive'
  if (hrPos) return 'HR_POS_HER2_NEG'

  // er negative here; TNBC also requires pr negative.
  if (er === 'negative' && pr === 'negative') return 'TNBC'

  // e.g. er negative but pr unknown -> cannot confirm TNBC.
  return 'INDETERMINATE'
}
