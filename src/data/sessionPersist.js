// Browser-memory intake persistence. Stores catalog scalars only.
// unknown stays unknown — never coerced to false.

import { FIELD_CATALOG } from './patientModel.js'
import { upgradeSavedPatient } from './upgradeSavedPatient.js'

export const PATIENT_STORAGE_KEY = 'concordance.patient'

function defaultStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  return undefined
}

export function serializePatient(patient = {}) {
  const out = {}
  if (!patient || typeof patient !== 'object') return out
  for (const field of FIELD_CATALOG) {
    if (patient[field.key] !== undefined) {
      out[field.key] = patient[field.key]
    }
  }
  return out
}

export function savePatient(patient, storage = defaultStorage()) {
  if (!storage || !patient) return
  try {
    storage.setItem(PATIENT_STORAGE_KEY, JSON.stringify(serializePatient(patient)))
  } catch {
    // Storage may be unavailable (quota / private mode). Intake still works in memory.
  }
}

export function loadPatient(storage = defaultStorage()) {
  if (!storage) return null
  try {
    const raw = storage.getItem(PATIENT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return serializePatient(upgradeSavedPatient(parsed))
  } catch {
    return null
  }
}

export function clearPatient(storage = defaultStorage()) {
  if (!storage) return
  try {
    storage.removeItem(PATIENT_STORAGE_KEY)
  } catch {
    // Storage may be unavailable (quota / private mode). Intake still works in memory.
  }
}
