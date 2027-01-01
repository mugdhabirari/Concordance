// Questions that only make sense for breast cancer. No other cancer may reuse these names,
// so an answer given for one cancer can never be read by another.

// Every test on file is recorded the same way. 'not_done' is an answer; unknown is not.
const TEST_STATES = ['not_done', 'ordered', 'on_file', 'failed']
const MUTATION_TEST_STATES = ['not_done', 'ordered', 'no_mutation', 'mutation_found', 'failed']

export const BREAST_FIELDS = [
  // Demographics & history
  { key: 'menopausal_status', group: 'demographics', label: 'Menopausal status', type: 'enum', options: ['pre', 'post'] },
  { key: 'family_history_breast_ovarian', group: 'demographics', label: 'Family history (breast/ovarian)', type: 'enum', options: ['none', 'limited', 'significant'] },
  { key: 'ancestry_high_risk_founder', group: 'demographics', label: 'Ancestry with higher BRCA risk', type: 'boolean' },
  { key: 'personal_history_prior_breast_ca', group: 'demographics', label: 'Earlier breast cancer', type: 'boolean' },
  { key: 'ecog_performance_status', group: 'demographics', label: 'ECOG performance status', type: 'enum', options: ['0', '1', '2', '3', '4'] },
  { key: 'significant_comorbidity', group: 'demographics', label: 'Significant comorbidity', type: 'boolean' },
  { key: 'patient_declines_chemotherapy', group: 'demographics', label: 'Patient declines chemotherapy', type: 'boolean' },

  // Pathology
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
  { key: 'setting', group: 'setting', label: 'Has the cancer spread?', type: 'enum', options: ['early_operable', 'locally_advanced', 'local_recurrence', 'metastatic'],
    labels: { local_recurrence: 'Came back in the breast or nearby nodes' } },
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
