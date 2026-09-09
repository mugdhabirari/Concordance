import { describe, expect, it } from 'vitest'
import { createPatient, UNKNOWN } from './patientModel.js'
import {
  CASES_KEY,
  ACTIVE_CASE_KEY,
  caseLabel,
  makeCase,
  listCases,
  upsertCase,
  removeCase,
  getActiveCaseId,
  setActiveCaseId,
} from './caseLibrary.js'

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

describe('caseLibrary', () => {
  it('labels a case from name and MRN, else Untitled patient', () => {
    expect(caseLabel({ patient_name: 'Example A', mrn: '0001' })).toBe('Example A · 0001')
    expect(caseLabel({ patient_name: '  ', mrn: '' })).toBe('Untitled patient')
  })

  it('upserts scalars only and keeps unknown as unknown', () => {
    const storage = memoryStorage()
    const patient = createPatient({
      patient_name: 'Example A',
      mrn: '0001',
      er_status: UNKNOWN,
    })
    const record = makeCase(patient)
    const listed = upsertCase(record, storage)

    expect(listed).toHaveLength(1)
    expect(listed[0].patient.patient_name).toBe('Example A')
    expect(listed[0].patient.er_status).toBe(UNKNOWN)
    expect(listed[0].patient.er_status).not.toBe(false)
    expect(listed[0].patient).not.toHaveProperty('progression_events')
    expect(JSON.parse(storage.data[CASES_KEY])[0].patient).not.toHaveProperty('molecular_tests')
  })

  it('removeCase drops the row and clears active id when it was selected', () => {
    const storage = memoryStorage()
    const a = makeCase(createPatient({ patient_name: 'A' }))
    const b = makeCase(createPatient({ patient_name: 'B' }))
    upsertCase(a, storage)
    upsertCase(b, storage)
    setActiveCaseId(a.id, storage)

    const left = removeCase(a.id, storage)
    expect(left.map((row) => row.patient.patient_name)).toEqual(['B'])
    expect(getActiveCaseId(storage)).toBeNull()
    expect(storage.getItem(ACTIVE_CASE_KEY)).toBeNull()
  })
})
