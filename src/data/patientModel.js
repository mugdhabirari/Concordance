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
//
// Questions that belong to one cancer live in src/cancers/<cancer>/fields.js.

import { CANCERS } from '../cancers/index.js'
import { normalizeClinicalHistory } from './clinicalHistory.js'
import { UNKNOWN, isUnknown } from './unknown.js'

export { UNKNOWN, isUnknown }

// Field groups in intake order.
export const GROUPS = [
  { id: 'cancer', label: 'Cancer', note: 'Each cancer has its own questions and its own test table' },
  { id: 'identity', label: 'Patient', note: 'For display only' },
  { id: 'demographics', label: 'History', note: null },
  { id: 'pathology', label: 'Pathology', note: 'From the pathology report' },
  { id: 'setting', label: 'Where the patient is now', note: null },
  { id: 'treatment', label: 'Treatment', note: null },
  { id: 'results', label: 'Tests on file', note: 'What has been ordered and what has come back' },
  { id: 'administrative', label: 'Administrative', note: null },
]

// type: 'enum' | 'boolean' | 'integer' | 'decimal' | 'date' | 'text' | 'list'
// options: for enums, the selectable values (excluding UNKNOWN, which is always
//          offered separately by the UI).
// labels:  display text for option values that mean something else in another cancer.
// displayOnly: identity fields, never read by any rule.

// Asked for every patient, whichever cancer.
const SHARED_FIELDS = [
  { key: 'cancer', group: 'cancer', label: 'Which cancer?', type: 'enum', options: [...CANCERS.map((cancer) => cancer.id), 'another'],
    labels: { ...Object.fromEntries(CANCERS.map((cancer) => [cancer.id, cancer.label])), another: 'Another cancer' } },
  { key: 'patient_name', group: 'identity', label: 'Patient name', type: 'text', displayOnly: true },
  { key: 'mrn', group: 'identity', label: 'MRN', type: 'text', displayOnly: true },
  { key: 'date_of_birth', group: 'identity', label: 'Date of birth', type: 'date', displayOnly: true },
  { key: 'sex', group: 'identity', label: 'Sex', type: 'enum', options: ['female', 'male'] },
  { key: 'ordering_physician', group: 'identity', label: 'Ordering physician', type: 'text', displayOnly: true },
  { key: 'institution', group: 'identity', label: 'Institution', type: 'text', displayOnly: true },
  { key: 'age', group: 'demographics', label: 'Age', type: 'integer' },
  { key: 'diagnosis_confirmed', group: 'pathology', label: 'Diagnosis confirmed', type: 'boolean' },
]

export const FIELD_CATALOG = [...SHARED_FIELDS, ...CANCERS.flatMap((cancer) => cancer.fields)]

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
