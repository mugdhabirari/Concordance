// Patient data model.
//
// This module is pure data + construction. It contains NO clinical decision
// logic (that lives in src/engine). It defines:
//   1. UNKNOWN — the first-class "not answered" value for every field.
//   2. FIELD_CATALOG — a typed description of every field the app can hold,
//      grouped and ordered, used by both the engine and the intake form.
//   3. createPatient() — a factory producing a patient object whose every
//      non-identity field is UNKNOWN by default: every value is explicitly
//      chosen or explicitly unknown.
//   4. deriveSubtype() — works out the cancer type. It is NEVER an input.

import { normalizeClinicalHistory } from './clinicalHistory.js'

// A single sentinel for "not answered". Matches the spec's `unknown` enum token
// so KB/enum comparisons and the missing-data check use the same value.
export const UNKNOWN = 'unknown'

// Field groups in intake order.
export const GROUPS = [
  { id: 'identity', label: 'Patient', note: 'For display only' },
  { id: 'demographics', label: 'History', note: null },
  { id: 'pathology', label: 'Pathology', note: 'From the pathology report' },
  { id: 'setting', label: 'Where the patient is now', note: null },
  { id: 'treatment', label: 'Treatment', note: null },
  { id: 'results', label: 'Tests on file', note: 'What has been ordered and what has come back' },
  { id: 'administrative', label: 'Administrative', note: null },
]

// Every test on file is recorded the same way. 'not_done' is an answer; unknown is not.
const TEST_STATES = ['not_done', 'ordered', 'on_file', 'failed']
const MUTATION_TEST_STATES = ['not_done', 'ordered', 'no_mutation', 'mutation_found', 'failed']

// type: 'enum' | 'boolean' | 'integer' | 'decimal' | 'date' | 'text' | 'list'
// options: for enums, the selectable values (excluding UNKNOWN, which is always
//          offered separately by the UI).
// displayOnly: identity fields, never read by any rule.
export const FIELD_CATALOG = [
  // Identity — display only
  { key: 'patient_name', group: 'identity', label: 'Patient name', type: 'text', displayOnly: true },
  { key: 'mrn', group: 'identity', label: 'MRN', type: 'text', displayOnly: true },
  { key: 'date_of_birth', group: 'identity', label: 'Date of birth', type: 'date', displayOnly: true },
  { key: 'sex', group: 'identity', label: 'Sex', type: 'enum', options: ['female', 'male'] },
  { key: 'ordering_physician', group: 'identity', label: 'Ordering physician', type: 'text', displayOnly: true },
  { key: 'institution', group: 'identity', label: 'Institution', type: 'text', displayOnly: true },

  // Demographics & history
  { key: 'age', group: 'demographics', label: 'Age', type: 'integer' },
  { key: 'menopausal_status', group: 'demographics', label: 'Menopausal status', type: 'enum', options: ['pre', 'post'] },
  { key: 'family_history_breast_ovarian', group: 'demographics', label: 'Family history (breast/ovarian)', type: 'enum', options: ['none', 'limited', 'significant'] },
  { key: 'ancestry_high_risk_founder', group: 'demographics', label: 'Ancestry with higher BRCA risk', type: 'boolean' },
  { key: 'personal_history_prior_breast_ca', group: 'demographics', label: 'Earlier breast cancer', type: 'boolean' },
  { key: 'ecog_performance_status', group: 'demographics', label: 'ECOG performance status', type: 'enum', options: ['0', '1', '2', '3', '4'] },
  { key: 'significant_comorbidity', group: 'demographics', label: 'Significant comorbidity', type: 'boolean' },
  { key: 'patient_declines_chemotherapy', group: 'demographics', label: 'Patient declines chemotherapy', type: 'boolean' },

  // Pathology
  { key: 'diagnosis_confirmed', group: 'pathology', label: 'Diagnosis confirmed', type: 'boolean' },
  { key: 'histology', group: 'pathology', label: 'Histology', type: 'enum', options: ['IDC', 'ILC', 'other'] },
  { key: 'invasive', group: 'pathology', label: 'Invasive', type: 'boolean' },
  { key: 'histologic_grade', group: 'pathology', label: 'Histologic grade', type: 'enum', options: ['1', '2', '3'] },
  { key: 'tumor_size_cm', group: 'pathology', label: 'Tumor size (cm)', type: 'decimal' },
  { key: 'er_status', group: 'pathology', label: 'ER status', type: 'enum', options: ['positive', 'negative'] },
  { key: 'pr_status', group: 'pathology', label: 'PR status', type: 'enum', options: ['positive', 'negative'] },
  { key: 'her2_status', group: 'pathology', label: 'HER2 status', type: 'enum', options: ['positive', 'negative', 'low', 'ultralow'] },
  { key: 'her2_ihc_score', group: 'pathology', label: 'HER2 IHC score', type: 'enum', options: ['0', '1+', '2+', '3+'] },
  { key: 'her2_ish_result', group: 'pathology', label: 'HER2 ISH result', type: 'enum', options: ['amplified', 'not_amplified', 'not_done'] },
  { key: 'node_status', group: 'pathology', label: 'Lymph nodes', type: 'enum', options: ['negative', 'micrometastasis', '1_to_3', '4_plus'] },
  { key: 'ki67_percent', group: 'pathology', label: 'Ki-67 (%)', type: 'integer' },
  { key: 'lvi', group: 'pathology', label: 'Lymphovascular invasion', type: 'boolean' },
  { key: 'margin_status', group: 'pathology', label: 'Margin status', type: 'enum', options: ['negative', 'positive', 'n/a'] },
  { key: 'specimen_type', group: 'pathology', label: 'Specimen type', type: 'enum', options: ['core_biopsy', 'surgical_excision', 'fna_cytology'] },
  { key: 'specimen_date', group: 'pathology', label: 'Specimen date', type: 'date' },
  { key: 'archival_block_available', group: 'pathology', label: 'Archival block available', type: 'boolean' },
  { key: 'tissue_adequacy', group: 'pathology', label: 'Tissue adequacy', type: 'enum', options: ['adequate', 'limited', 'exhausted'] },

  // Disease setting
  { key: 'setting', group: 'setting', label: 'Has the cancer spread?', type: 'enum', options: ['early_operable', 'locally_advanced', 'local_recurrence', 'metastatic'] },
  { key: 'clinical_stage', group: 'setting', label: 'Clinical stage', type: 'enum', options: ['I', 'II', 'III', 'IV'] },
  { key: 'metastatic_sites', group: 'setting', label: 'Metastatic sites', type: 'list' },
  { key: 'date_of_metastatic_diagnosis', group: 'setting', label: 'Date of metastatic diagnosis', type: 'date' },

  // Treatment history
  { key: 'treatment_naive', group: 'treatment', label: 'Treatment-naive', type: 'boolean' },
  { key: 'prior_neoadjuvant_therapy', group: 'treatment', label: 'Prior neoadjuvant therapy', type: 'boolean' },
  { key: 'prior_adjuvant_chemotherapy', group: 'treatment', label: 'Prior adjuvant chemotherapy', type: 'boolean' },
  { key: 'completed_5yr_endocrine', group: 'treatment', label: 'About 5 years of hormone therapy complete?', type: 'boolean' },
  { key: 'current_line_of_therapy', group: 'treatment', label: 'Current line of therapy', type: 'integer' },
  { key: 'progressing_on_endocrine_therapy', group: 'treatment', label: 'Progressing on endocrine therapy', type: 'boolean' },
  { key: 'prior_endocrine_agent', group: 'treatment', label: 'Past hormone therapy', type: 'enum', options: ['AI', 'SERD', 'tamoxifen', 'none'] },
  { key: 'prior_adc_exposure', group: 'treatment', label: 'Prior ADC exposure', type: 'boolean' },
  { key: 'chemotherapy_already_indicated', group: 'treatment', label: 'Chemotherapy already indicated', type: 'boolean' },
  { key: 'chemotherapy_feasibility', group: 'treatment', label: 'Has the treating clinician determined whether chemotherapy is feasible?', type: 'enum', options: ['feasible', 'not_feasible', 'uncertain'], unknownLabel: 'Not assessed / unknown' },
  { key: 'surgery_planned', group: 'treatment', label: 'Surgery planned', type: 'boolean' },
  { key: 'treatment_start_target_date', group: 'treatment', label: 'Treatment start target date', type: 'date' },

  // Added with the test table (CON-021)
  { key: 'surgery_done', group: 'setting', label: 'Has surgery been done?', type: 'boolean' },
  { key: 'metastatic_treatment_status', group: 'setting', label: 'Treatment for the metastatic cancer', type: 'enum', options: ['not_started', 'on_first_treatment', 'progressed'] },
  { key: 'chemotherapy_decision', group: 'treatment', label: 'Is chemotherapy still being decided?', type: 'enum', options: ['open', 'given', 'ruled_out'], unknownLabel: 'Not assessed / unknown' },
  { key: 'on_ai_and_cdk46', group: 'treatment', label: 'On an aromatase inhibitor plus a CDK4/6 inhibitor?', type: 'boolean' },
  { key: 'first_treatment_start_date', group: 'treatment', label: 'First treatment started on', type: 'date' },
  { key: 'relapsed_on_endocrine', group: 'treatment', label: 'Did the cancer come back during or after hormone therapy?', type: 'boolean' },
  { key: 'latest_progression_date', group: 'treatment', label: 'Latest progression seen on', type: 'date' },
  { key: 'test_receptors_new_tumour', group: 'results', label: 'ER, PR and HER2 on the new tumour', type: 'enum', options: TEST_STATES },
  { key: 'test_her2_low', group: 'results', label: 'HER2-low or ultralow reading', type: 'enum', options: TEST_STATES },
  { key: 'test_brca', group: 'results', label: 'Inherited BRCA1/2', type: 'enum', options: TEST_STATES },
  { key: 'test_recurrence', group: 'results', label: 'Recurrence score (Oncotype DX and similar)', type: 'enum', options: TEST_STATES },
  { key: 'test_bci', group: 'results', label: 'Breast Cancer Index', type: 'enum', options: TEST_STATES },
  { key: 'test_pdl1', group: 'results', label: 'PD-L1', type: 'enum', options: TEST_STATES },
  { key: 'test_esr1', group: 'results', label: 'ESR1 in blood', type: 'enum', options: MUTATION_TEST_STATES },
  { key: 'esr1_test_date', group: 'results', label: 'Last ESR1 test done on', type: 'date' },
  { key: 'test_pi3k', group: 'results', label: 'PIK3CA, AKT1 and PTEN', type: 'enum', options: MUTATION_TEST_STATES },
  { key: 'pi3k_sample', group: 'results', label: 'PIK3CA, AKT1 and PTEN sample', type: 'enum', options: ['tissue', 'blood', 'both'] },
  { key: 'test_panel', group: 'results', label: 'Broad tumour DNA panel (MSI, TMB, NTRK, RET)', type: 'enum', options: TEST_STATES },

  // Older answers, kept so saved patients and the structured-history rules still work.
  // No longer shown in the form or read by the checker; see upgradeSavedPatient.js.
  { key: 'recurrence_assay_ordered', group: 'results', label: 'Recurrence assay ordered', type: 'enum', options: ['none', 'oncotype_dx', 'prosigna', 'mammaprint', 'endopredict', 'bci'] },
  { key: 'germline_testing_done', group: 'results', label: 'Germline testing done', type: 'enum', options: ['none', 'brca_only', 'panel'] },
  { key: 'somatic_ngs_done', group: 'results', label: 'Somatic NGS done', type: 'enum', options: ['none', 'tissue', 'ctdna', 'both'] },
  { key: 'somatic_ngs_date', group: 'results', label: 'Somatic NGS date', type: 'date' },
  { key: 'pdl1_done', group: 'results', label: 'PD-L1 done', type: 'boolean' },
  { key: 'esr1_tested_this_progression', group: 'results', label: 'ESR1 tested this progression', type: 'boolean' },
  { key: 'her2_reassessed_for_low', group: 'results', label: 'HER2 reassessed for low/ultralow', type: 'boolean' },

  // Administrative — advisory only
  { key: 'payer', group: 'administrative', label: 'Payer', type: 'text' },
  { key: 'institution_formulary_preference', group: 'administrative', label: 'Formulary preference', type: 'text' },
  { key: 'send_out_capability', group: 'administrative', label: 'Send-out capability', type: 'boolean' },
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

// HER2 result worked out from the recorded status, IHC and ISH together.
// value is 'positive' | 'negative' | null. When null, `need` says what would settle it and
// `unfinished` is true if the lab work itself is incomplete (IHC 2+ with no ISH).
export function deriveHer2(patient) {
  const { her2_status: status, her2_ihc_score: ihc, her2_ish_result: ish } = patient
  const pending = (need, unfinished = false) => ({ value: null, need, unfinished })

  if (ihc === '2+' && ish === 'not_done') return pending('HER2 ISH result (IHC was 2+)', true)

  const fromLab = ihc === '3+' || ish === 'amplified'
    ? 'positive'
    : ihc === '0' || ihc === '1+' || (ihc === '2+' && ish === 'not_amplified')
      ? 'negative'
      : null
  const stated = isUnknown(status) ? null : status === 'positive' ? 'positive' : 'negative'

  if (stated && fromLab && stated !== fromLab) return pending('HER2 answers that agree (the status and the IHC or ISH result differ)')
  const value = stated || fromLab
  if (value) return { value, need: null, unfinished: false }
  return pending(ihc === '2+' ? 'HER2 ISH result (IHC was 2+)' : 'HER2 result')
}

// Derived subtype. NEVER asked; always computed from receptor fields.
// Returns one of: 'HER2_POSITIVE' | 'HR_POS_HER2_NEG' | 'TNBC' | 'INDETERMINATE'.
// If any receptor input needed for the matched branch is unknown, returns
// INDETERMINATE — the model never infers a subtype from partial receptors.
export function deriveSubtype(patient) {
  const er = patient.er_status
  const pr = patient.pr_status
  const her2 = deriveHer2(patient).value

  if (her2 === 'positive') return 'HER2_POSITIVE'
  if (her2 === null) return 'INDETERMINATE'

  // ER unknown -> cannot place on HR axis.
  if (isUnknown(er)) return 'INDETERMINATE'

  const hrPos = er === 'positive' || pr === 'positive'
  if (hrPos) return 'HR_POS_HER2_NEG'

  // er negative here; TNBC also requires pr negative.
  if (er === 'negative' && pr === 'negative') return 'TNBC'

  // e.g. er negative but pr unknown -> cannot confirm TNBC.
  return 'INDETERMINATE'
}
