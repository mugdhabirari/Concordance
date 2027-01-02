// The breast tree: where is the patient now, and which type of breast cancer is it?
// Those two answers pick the rows of the test table.

import { HISTORY_SOURCE, getCurrentProgression } from '../../data/clinicalHistory.js'
import { isUnknown } from '../../data/unknown.js'
import { disagrees, historySource } from '../../engine/history.js'
import { SITUATION as S } from './testTable.js'
import { deriveHer2, deriveSubtype } from './type.js'

const TYPE_LABEL = {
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

// { id, label, her2, need, unfinished }. id is null until the receptor results settle it.
export function cancerType(patient) {
  const her2 = deriveHer2(patient)
  const subtype = deriveSubtype(patient)
  const id = subtype === 'INDETERMINATE' ? null : subtype
  if (id) return { id, label: TYPE_LABEL[id], her2: her2.value, need: null, unfinished: false }
  if (her2.value === null) return { id, label: null, her2: null, need: her2.need, unfinished: her2.unfinished }
  return {
    id,
    label: null,
    her2: her2.value,
    need: isUnknown(patient.er_status) ? 'ER result' : 'PR result',
    unfinished: false,
  }
}

// { value: 'not_started' | 'on_first_treatment' | 'progressed' | null, need }
function progressionState(patient) {
  const source = historySource(patient, 'progression_events')
  const answered = patient.metastatic_treatment_status

  if (source === HISTORY_SOURCE.INVALID) return { value: null, need: 'a readable progression history' }
  if (source === HISTORY_SOURCE.STRUCTURED) {
    if (disagrees(patient, 'progressing_on_endocrine_therapy')) {
      return { value: null, need: 'progression answers that agree with each other' }
    }
    if (getCurrentProgression(patient)) return { value: 'progressed', need: null }
    if (patient.progression_events.length > 0) return { value: null, need: 'which progression is the current one' }
    if (answered === 'progressed') return { value: null, need: 'progression answers that agree with each other' }
  }
  return isUnknown(answered)
    ? { value: null, need: 'whether treatment has started and whether the cancer has progressed' }
    : { value: answered, need: null }
}

const at = (id) => ({ id, need: null, notCovered: null })
const needs = (need) => ({ id: null, need, notCovered: null })
const notCovered = (reason) => ({ id: null, need: null, notCovered: reason })

export function findSituation(patient, type) {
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
