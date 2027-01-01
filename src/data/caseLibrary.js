// Local case file — multiple patients in this browser. Catalog scalars only.

import { serializePatient } from './sessionPersist.js'
import { upgradeSavedPatient } from './upgradeSavedPatient.js'

export const CASES_KEY = 'concordance.cases'
export const ACTIVE_CASE_KEY = 'concordance.activeCase'

function defaultStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  return undefined
}

function newId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `c_${Date.now()}_${Math.random().toString(16).slice(2)}`
}

export function caseLabel(patient = {}) {
  const name = String(patient.patient_name || '').trim()
  const mrn = String(patient.mrn || '').trim()
  if (name && mrn) return `${name} · ${mrn}`
  if (name) return name
  if (mrn) return `MRN ${mrn}`
  return 'Untitled patient'
}

export function makeCase(patient = {}) {
  return {
    id: newId(),
    updatedAt: Date.now(),
    patient: serializePatient(patient),
  }
}

export function listCases(storage = defaultStorage()) {
  if (!storage) return []
  try {
    const raw = storage.getItem(CASES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((row) => row && typeof row === 'object' && typeof row.id === 'string')
      .map((row) => ({
        id: row.id,
        updatedAt: typeof row.updatedAt === 'number' ? row.updatedAt : 0,
        patient: serializePatient(upgradeSavedPatient(row.patient || {})),
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

function writeCases(cases, storage) {
  if (!storage) return
  try {
    storage.setItem(CASES_KEY, JSON.stringify(cases))
  } catch {
    // quota / private mode — intake still works in memory
  }
}

export function upsertCase(record, storage = defaultStorage()) {
  if (!record || !record.id) return listCases(storage)
  const next = {
    id: record.id,
    updatedAt: Date.now(),
    patient: serializePatient(record.patient || {}),
  }
  const cases = listCases(storage).filter((row) => row.id !== next.id)
  cases.unshift(next)
  writeCases(cases, storage)
  return cases
}

export function removeCase(id, storage = defaultStorage()) {
  const cases = listCases(storage).filter((row) => row.id !== id)
  writeCases(cases, storage)
  if (getActiveCaseId(storage) === id) setActiveCaseId(null, storage)
  return cases
}

export function getActiveCaseId(storage = defaultStorage()) {
  if (!storage) return null
  try {
    return storage.getItem(ACTIVE_CASE_KEY) || null
  } catch {
    return null
  }
}

export function setActiveCaseId(id, storage = defaultStorage()) {
  if (!storage) return
  try {
    if (!id) storage.removeItem(ACTIVE_CASE_KEY)
    else storage.setItem(ACTIVE_CASE_KEY, id)
  } catch {
    // ignore
  }
}
