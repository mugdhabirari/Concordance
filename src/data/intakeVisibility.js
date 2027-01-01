// Which questions the intake form shows. Form flow only: nothing here recommends a test.
//
// Short on purpose: the form asks what the tree needs, then only what the rows of the test
// table in play need. A new row brings its own questions with it. The cancer type is never
// asked, because it is worked out from ER, PR and HER2.

import { FIELD_CATALOG, GROUPS, isUnknown } from './patientModel.js'
import { TEST_TABLE } from '../engine/testTable.js'
import { cancerType, findSituation } from '../engine/situation.js'

const ALWAYS = ['patient_name', 'mrn', 'age', 'diagnosis_confirmed', 'setting']
const ONCE_CONFIRMED = ['er_status', 'pr_status', 'her2_status', 'her2_ihc_score', 'her2_ish_result']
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

export function visibleFieldKeys(patient) {
  const keys = new Set(ALWAYS)
  if (patient.diagnosis_confirmed !== true) return keys

  const type = cancerType(patient)
  const add = (key) => {
    if (!FOLLOW_UP[key] || FOLLOW_UP[key](patient, type)) keys.add(key)
  }
  ONCE_CONFIRMED.forEach(add)
  if (patient.setting === 'metastatic') add('metastatic_treatment_status')
  if (patient.setting === 'early_operable' || patient.setting === 'locally_advanced') {
    EARLY.forEach(add)
    add('completed_5yr_endocrine')
  }

  const situation = findSituation(patient, type)
  for (const row of TEST_TABLE) {
    if (!row.when.includes(situation.id)) continue
    if (row.types !== 'any' && type.id !== null && !row.types.includes(type.id)) continue
    for (const key of [...(row.asks || []), row.field]) if (key) add(key)
  }
  return keys
}

// Groups in form order, each with only its visible fields. Empty groups drop out.
export function visibleGroups(patient) {
  const keys = visibleFieldKeys(patient)
  return GROUPS
    .map((group) => ({ ...group, fields: FIELD_CATALOG.filter((field) => field.group === group.id && keys.has(field.key)) }))
    .filter((group) => group.fields.length > 0)
}
