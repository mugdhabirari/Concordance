// Which questions the intake form shows. Form flow only: nothing here recommends a test.
//
// The first question is always which cancer it is. Until that is answered nothing else
// medical is asked, and after that only the questions of that one cancer appear.

import { CANCERS, getCancer } from '../cancers/index.js'
import { FIELD_CATALOG, GROUPS } from './patientModel.js'

export function visibleFieldKeys(patient, cancers = CANCERS) {
  const keys = new Set(['cancer', 'patient_name', 'mrn'])
  const cancer = getCancer(patient.cancer, cancers)
  if (!cancer) return keys
  keys.add('age').add('diagnosis_confirmed')
  if (patient.diagnosis_confirmed === true) cancer.visibleFields(patient).forEach((key) => keys.add(key))
  return keys
}

// Groups in form order, each with only its visible fields. Empty groups drop out.
export function visibleGroups(patient) {
  const keys = visibleFieldKeys(patient)
  return GROUPS
    .map((group) => ({ ...group, fields: FIELD_CATALOG.filter((field) => field.group === group.id && keys.has(field.key)) }))
    .filter((group) => group.fields.length > 0)
}
