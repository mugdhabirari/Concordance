// Which breast cancer questions the form shows. Form flow only: nothing here recommends a
// test. It asks what the tree needs, then what the rows of the test table in play need.

import { isUnknown } from '../../data/unknown.js'
import { rowFields } from '../../engine/rowFields.js'
import { TEST_TABLE } from './testTable.js'
import { cancerType, findSituation } from './tree.js'

const PATHOLOGY = ['er_status', 'pr_status', 'her2_status', 'her2_ihc_score', 'her2_ish_result']
const EARLY = ['invasive', 'surgery_done']

// Up to 65 an inherited test applies whatever the family history, so the form does not ask.
const ageSettlesIt = (p) => !isUnknown(p.age) && Number(p.age) <= 65
const mutationTested = (value) => value === 'no_mutation' || value === 'mutation_found'

// Follow-up questions that only make sense after another answer.
const FOLLOW_UP = {
  family_history_breast_ovarian: (p) => !ageSettlesIt(p),
  ancestry_high_risk_founder: (p) => !ageSettlesIt(p),
  personal_history_prior_breast_ca: (p) => !ageSettlesIt(p),
  completed_5yr_endocrine: (p, type) => p.surgery_done === true && type.id !== 'TNBC',
  first_treatment_start_date: (p) => p.on_ai_and_cdk46 === true,
  esr1_test_date: (p) => mutationTested(p.test_esr1),
  latest_progression_date: (p) => p.metastatic_treatment_status === 'progressed' && mutationTested(p.test_esr1),
  pi3k_sample: (p) => mutationTested(p.test_pi3k),
}

export function visibleBreastFields(patient) {
  const type = cancerType(patient)
  const keys = ['setting', ...PATHOLOGY]
  if (patient.setting === 'metastatic') keys.push('metastatic_treatment_status')
  if (patient.setting === 'early_operable' || patient.setting === 'locally_advanced') keys.push(...EARLY, 'completed_5yr_endocrine')
  keys.push(...rowFields(TEST_TABLE, findSituation(patient, type).id, type.id))
  return keys.filter((key) => !FOLLOW_UP[key] || FOLLOW_UP[key](patient, type))
}
