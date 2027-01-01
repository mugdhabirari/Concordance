// The tree: where is the patient now, and which type of breast cancer is it?
// Those two answers pick the rows of the test table.

import { deriveHer2, deriveSubtype, isUnknown } from '../data/patientModel.js'
import { SITUATION as S } from './testTable.js'
import { progressionState } from './history.js'

export const TYPE_LABEL = {
  HR_POS_HER2_NEG: 'Hormone-positive, HER2-negative',
  HER2_POSITIVE: 'HER2-positive',
  TNBC: 'Triple-negative',
}

export const SITUATION_LABEL = {
  [S.NEW_DIAGNOSIS]: 'New diagnosis, before surgery',
  [S.AFTER_SURGERY]: 'After surgery',
  [S.FINISHING_HORMONES]: 'About 5 years into hormone therapy',
  [S.STARTING_TREATMENT]: 'Metastatic, starting treatment',
  [S.ON_FIRST_TREATMENT]: 'Metastatic, on first treatment',
  [S.PROGRESSED]: 'Metastatic, cancer has progressed',
}

// { id, her2, need, unfinished }. id is null until the receptor results settle it.
export function cancerType(patient) {
  const her2 = deriveHer2(patient)
  const subtype = deriveSubtype(patient)
  const id = subtype === 'INDETERMINATE' ? null : subtype
  if (id) return { id, her2: her2.value, need: null, unfinished: false }
  if (her2.value === null) return { id, her2: null, need: her2.need, unfinished: her2.unfinished }
  return {
    id,
    her2: her2.value,
    need: isUnknown(patient.er_status) ? 'ER result' : 'PR result',
    unfinished: false,
  }
}

const at = (id) => ({ id, need: null, notCovered: null })
const needs = (need) => ({ id: null, need, notCovered: null })
const notCovered = (reason) => ({ id: null, need: null, notCovered: reason })

export function findSituation(patient, type) {
  if (isUnknown(patient.diagnosis_confirmed)) return needs('whether the diagnosis is confirmed')
  if (patient.diagnosis_confirmed !== true) return notCovered('Tests are judged only once the diagnosis is confirmed.')
  if (isUnknown(patient.setting)) return needs('whether the cancer has spread')
  if (patient.setting === 'local_recurrence') {
    return notCovered('Cancer that came back only in the breast or nearby nodes is not covered yet.')
  }

  if (patient.setting === 'metastatic') {
    const state = progressionState(patient)
    if (state.need) return needs(state.need)
    return at({
      not_started: S.STARTING_TREATMENT,
      on_first_treatment: S.ON_FIRST_TREATMENT,
      progressed: S.PROGRESSED,
    }[state.value])
  }

  if (isUnknown(patient.invasive)) return needs('whether the cancer is invasive')
  if (patient.invasive === false) return notCovered('Non-invasive cancer (DCIS) is not covered yet.')
  if (isUnknown(patient.surgery_done)) return needs('whether surgery has been done')
  if (patient.surgery_done === false) return at(S.NEW_DIAGNOSIS)
  // Hormone therapy is not given for triple-negative cancer, so the question is skipped.
  if (type.id === 'TNBC') return at(S.AFTER_SURGERY)
  if (isUnknown(patient.completed_5yr_endocrine)) return needs('whether about 5 years of hormone therapy are complete')
  return at(patient.completed_5yr_endocrine ? S.FINISHING_HORMONES : S.AFTER_SURGERY)
}
