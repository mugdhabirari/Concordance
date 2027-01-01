// One-time upgrade for patients saved in the browser before the test table (CON-021).
// Copies each older answer to the field that replaced it, only where the meaning is the
// same, then clears the older answer so it cannot refill a field the user later changes.
// Anything that does not map cleanly stays unknown.

import { UNKNOWN, isUnknown } from './unknown.js'

const yesNo = (ifTrue, ifFalse) => (value) => (value === true ? ifTrue : value === false ? ifFalse : UNKNOWN)
const doneUnless = (none) => (value) => (value === none ? 'not_done' : 'on_file')

const MOVES = [
  ['germline_testing_done', 'test_brca', doneUnless('none')],
  ['somatic_ngs_done', 'test_panel', doneUnless('none')],
  ['pdl1_done', 'test_pdl1', yesNo('on_file', 'not_done')],
  ['her2_reassessed_for_low', 'test_her2_low', yesNo('on_file', 'not_done')],
  // The old "tested" flag never said what the result was, so only "not tested" carries over.
  ['esr1_tested_this_progression', 'test_esr1', yesNo(UNKNOWN, 'not_done')],
  ['progressing_on_endocrine_therapy', 'metastatic_treatment_status', yesNo('progressed', UNKNOWN)],
]

function chemotherapyDecision(saved) {
  if (saved.prior_adjuvant_chemotherapy === true || saved.chemotherapy_already_indicated === true) return 'given'
  if (saved.patient_declines_chemotherapy === true || saved.chemotherapy_feasibility === 'not_feasible') return 'ruled_out'
  const open = saved.chemotherapy_feasibility === 'feasible'
    && saved.prior_adjuvant_chemotherapy === false
    && saved.chemotherapy_already_indicated === false
    && saved.patient_declines_chemotherapy === false
  return open ? 'open' : UNKNOWN
}

export function upgradeSavedPatient(saved) {
  if (!saved || typeof saved !== 'object') return saved
  const next = { ...saved }
  // Everyone saved before there was a choice of cancer was a breast cancer patient.
  if (next.cancer === undefined && Object.keys(saved).length > 0) next.cancer = 'breast'
  const fill = (key, value) => {
    if (isUnknown(next[key]) && !isUnknown(value)) next[key] = value
  }

  for (const [from, to, convert] of MOVES) {
    if (isUnknown(saved[from])) continue
    fill(to, convert(saved[from]))
    next[from] = UNKNOWN
  }

  const assay = saved.recurrence_assay_ordered
  if (!isUnknown(assay)) {
    if (assay === 'none') fill('test_recurrence', 'not_done')
    else fill(assay === 'bci' ? 'test_bci' : 'test_recurrence', 'ordered')
    next.recurrence_assay_ordered = UNKNOWN
  }

  const chemoFields = ['prior_adjuvant_chemotherapy', 'chemotherapy_already_indicated', 'patient_declines_chemotherapy', 'chemotherapy_feasibility']
  if (chemoFields.some((key) => !isUnknown(saved[key]))) {
    fill('chemotherapy_decision', chemotherapyDecision(saved))
    for (const key of chemoFields) next[key] = UNKNOWN
  }
  return next
}
