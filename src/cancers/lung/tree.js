// The lung tree: small cell or not, which cell type, and where the patient is now.
// Those answers pick the rows of the test table.

import { isUnknown } from '../../data/unknown.js'
import { SITUATION as S } from './testTable.js'

export const SITUATION_LABEL = {
  [S.OPERABLE]: 'Can be removed by surgery',
  [S.NOT_OPERABLE]: 'Stage III, cannot be removed by surgery',
  [S.STARTING_TREATMENT]: 'Metastatic, starting treatment',
  [S.ON_TREATMENT]: 'Metastatic, on treatment',
  [S.AFTER_TARGETED]: 'Metastatic, progressed on a targeted drug',
  [S.AFTER_OTHER]: 'Metastatic, progressed after chemotherapy or immunotherapy',
}

// Cell type as the pathologist reports it -> the type the test table uses.
const TYPES = {
  adenocarcinoma: ['NON_SQUAMOUS', 'Non-small cell, adenocarcinoma'],
  other_non_small_cell: ['NON_SQUAMOUS', 'Non-small cell, large cell or other'],
  squamous: ['SQUAMOUS', 'Non-small cell, squamous'],
  small_cell: ['SMALL_CELL', 'Small cell'],
}

// { id, label, need }. id is null until the cell type is known.
export function cancerType(patient) {
  const [id, label] = TYPES[patient.lung_cell_type] || [null, null]
  return { id, label, need: id ? null : 'cell type' }
}

const at = (id) => ({ id, need: null, notCovered: null })
const needs = (need) => ({ id: null, need, notCovered: null })

export function findSituation(patient, type) {
  if (type.id === null) return needs('whether this is small cell or non-small cell lung cancer')
  if (type.id === 'SMALL_CELL') return { id: null, need: null, notCovered: 'Small cell lung cancer needs its own tests and is not covered yet.' }
  if (isUnknown(patient.lung_setting)) return needs('whether the cancer can be removed or has spread')
  if (patient.lung_setting === 'operable') return at(S.OPERABLE)
  if (patient.lung_setting === 'not_operable') return at(S.NOT_OPERABLE)
  if (isUnknown(patient.lung_treatment_status)) return needs('whether treatment has started and whether the cancer has progressed')
  if (patient.lung_treatment_status === 'not_started') return at(S.STARTING_TREATMENT)
  if (patient.lung_treatment_status === 'on_treatment') return at(S.ON_TREATMENT)
  if (isUnknown(patient.lung_last_treatment)) return needs('the last treatment before the cancer progressed')
  return at(patient.lung_last_treatment === 'targeted' ? S.AFTER_TARGETED : S.AFTER_OTHER)
}
