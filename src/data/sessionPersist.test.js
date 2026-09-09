import { describe, expect, it } from 'vitest'
import { createPatient, UNKNOWN } from './patientModel.js'
import { PATIENT_STORAGE_KEY, loadPatient, savePatient, clearPatient } from './sessionPersist.js'

function memoryStorage() {
  const data = {}
  return {
    data,
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null
    },
    setItem(key, value) {
      data[key] = String(value)
    },
    removeItem(key) {
      delete data[key]
    },
  }
}

describe('sessionPersist', () => {
  it('round-trips patient scalars through save/load without coercing unknown to false', () => {
    const storage = memoryStorage()
    const patient = createPatient({
      patient_name: 'Mugdha case',
      diagnosis_confirmed: true,
      personal_history_prior_breast_ca: false,
      er_status: UNKNOWN,
    })

    expect(patient.her2_status).toBe(UNKNOWN)
    expect(patient.progressing_on_endocrine_therapy).toBe(UNKNOWN)

    savePatient(patient, storage)
    const loaded = loadPatient(storage)

    expect(loaded).toEqual(expect.objectContaining({
      patient_name: 'Mugdha case',
      diagnosis_confirmed: true,
      personal_history_prior_breast_ca: false,
      er_status: UNKNOWN,
      her2_status: UNKNOWN,
      progressing_on_endocrine_therapy: UNKNOWN,
    }))
    expect(loaded.personal_history_prior_breast_ca).not.toBe(UNKNOWN)
    expect(loaded.er_status).not.toBe(false)
    expect(loaded.her2_status).not.toBe(false)
    expect(loaded.progressing_on_endocrine_therapy).not.toBe(false)
    expect(loaded).not.toHaveProperty('progression_events')
    expect(loaded).not.toHaveProperty('specimens')
    expect(loaded).not.toHaveProperty('molecular_tests')

    const payloads = Object.values(storage.data).map((raw) => JSON.parse(raw))
    expect(payloads).toHaveLength(1)
    expect(payloads[0]).not.toHaveProperty('progression_events')
    expect(payloads[0]).not.toHaveProperty('specimens')
    expect(payloads[0]).not.toHaveProperty('molecular_tests')

    const hydrated = createPatient(loaded)
    expect(hydrated.patient_name).toBe('Mugdha case')
    expect(hydrated.diagnosis_confirmed).toBe(true)
    expect(hydrated.personal_history_prior_breast_ca).toBe(false)
    expect(hydrated.er_status).toBe(UNKNOWN)
    expect(hydrated.her2_status).toBe(UNKNOWN)
  })

  it('returns null when storage is empty', () => {
    expect(loadPatient(memoryStorage())).toBeNull()
  })

  it('clearPatient removes PATIENT_STORAGE_KEY so loadPatient returns null', () => {
    const storage = memoryStorage()
    savePatient(createPatient({ patient_name: 'Mugdha case' }), storage)
    expect(storage.getItem(PATIENT_STORAGE_KEY)).not.toBeNull()

    clearPatient(storage)

    expect(storage.getItem(PATIENT_STORAGE_KEY)).toBeNull()
    expect(loadPatient(storage)).toBeNull()
  })
})
