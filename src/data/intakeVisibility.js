// Progressive disclosure for the intake form (brief T7): only show a field when
// it is relevant to a decision that could be pending. This is FORM FLOW, not
// clinical decision logic — it never recommends anything; it decides which
// questions are worth asking given what routing is known so far.
//
// subtype is NEVER a field here (it is derived, §2.8).

import { FIELD_CATALOG, GROUPS } from './patientModel.js'

// Always visible — identity plus the core routing/[req] fields that determine
// which decisions can even apply.
const ALWAYS = [
  'patient_name', 'mrn', 'date_of_birth', 'sex', 'ordering_physician', 'institution',
  'age', 'menopausal_status',
  'diagnosis_confirmed', 'invasive', 'er_status', 'pr_status', 'her2_status', 'node_status',
  'setting',
]

// Revealed once a diagnosis is confirmed (context + the always-relevant germline
// decision D2, which applies in every setting).
const WHEN_CONFIRMED = ['histology', 'clinical_stage']
const D2_FIELDS = [
  'germline_testing_done', 'family_history_breast_ovarian', 'personal_history_prior_breast_ca',
  'ancestry_high_risk_founder', 'surgery_planned',
]

// Early-operable / locally-advanced -> the D1 adjuvant-chemo decision domain.
const EARLY_FIELDS = [
  'histologic_grade', 'tumor_size_cm', 'ki67_percent', 'lvi', 'margin_status',
  'specimen_type', 'specimen_date', 'tissue_adequacy', 'archival_block_available',
  'treatment_naive', 'prior_neoadjuvant_therapy', 'prior_adjuvant_chemotherapy',
  'chemotherapy_already_indicated', 'chemotherapy_feasibility', 'patient_declines_chemotherapy',
  'ecog_performance_status', 'significant_comorbidity', 'completed_5yr_endocrine',
  'recurrence_assay_ordered', 'treatment_start_target_date',
]

// Metastatic -> the D3–D7 decision domain.
const METASTATIC_FIELDS = [
  'her2_ihc_score', 'her2_ish_result', 'her2_reassessed_for_low',
  'metastatic_sites', 'date_of_metastatic_diagnosis',
  'somatic_ngs_done', 'somatic_ngs_date', 'progressing_on_endocrine_therapy',
  'prior_endocrine_agent', 'esr1_tested_this_progression', 'pdl1_done',
  'current_line_of_therapy', 'prior_adc_exposure', 'tissue_adequacy',
  'ecog_performance_status', 'treatment_start_target_date',
]

export function visibleFieldKeys(patient) {
  const s = new Set(ALWAYS)
  if (patient.diagnosis_confirmed === true) {
    WHEN_CONFIRMED.forEach((k) => s.add(k))
    D2_FIELDS.forEach((k) => s.add(k))
    if (patient.setting === 'early_operable' || patient.setting === 'locally_advanced') {
      EARLY_FIELDS.forEach((k) => s.add(k))
    }
    if (patient.setting === 'metastatic') {
      METASTATIC_FIELDS.forEach((k) => s.add(k))
    }
  }
  return s
}

// Groups (in schema order, identity first) each containing only their currently
// visible fields; empty groups drop out. Administrative (§2.7, advisory) is
// omitted from the intake flow per brief T7.
export function visibleGroups(patient) {
  const keys = visibleFieldKeys(patient)
  return GROUPS
    .filter((g) => g.id !== 'administrative')
    .map((g) => ({
      ...g,
      fields: FIELD_CATALOG.filter((f) => f.group === g.id && keys.has(f.key)),
    }))
    .filter((g) => g.fields.length > 0)
}
