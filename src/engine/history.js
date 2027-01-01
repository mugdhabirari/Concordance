// Reads the state of a test, and of progression, from the patient record.
//
// The structured collections (molecular_tests, progression_events) win whenever they were
// supplied, including an explicit []. Otherwise the flat intake answers are used. A record
// that is invalid, or that contradicts an older answer, is never resolved by guessing: it
// comes back as unknown with a description of what to sort out.

import {
  HISTORY_SOURCE,
  TEST_ADEQUACY,
  TEST_LIFECYCLE,
  getCurrentProgression,
  isTestActive,
  isTestResultAvailable,
  testCoversAnalyte,
} from '../data/clinicalHistory.js'
import { validateClinicalHistory } from '../data/clinicalHistoryValidation.js'
import { isUnknown } from '../data/patientModel.js'
import { parseDay } from './dates.js'
import { TRI_UNKNOWN } from './triLogic.js'

const sourceOf = (patient, key) => patient?.clinical_history_sources?.[key] || HISTORY_SOURCE.ABSENT

// True when an older flat answer contradicts, or cannot be matched to, the structured record.
function disagrees(patient, legacyField) {
  if (!legacyField) return false
  return validateClinicalHistory(patient).warnings.some((warning) =>
    (warning.code === 'LEGACY_STRUCTURED_CONFLICT' && warning.legacy_field === legacyField) ||
    (warning.code === 'LEGACY_STRUCTURED_AMBIGUITY' && warning.legacy_fields?.includes(legacyField)))
}

// { value: 'not_started' | 'on_first_treatment' | 'progressed' | null, need }
export function progressionState(patient) {
  const source = sourceOf(patient, 'progression_events')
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

function compareWithProgression(testDay, progressionDay) {
  const test = parseDay(testDay)
  const progression = parseDay(progressionDay)
  return test && progression ? test >= progression : TRI_UNKNOWN
}

function structuredResult(patient, { testIds = [], analytes = [] }) {
  const ids = new Set(testIds)
  const matches = patient.molecular_tests.filter((record) =>
    ids.has(String(record.test_id || '').toLowerCase()) ||
    (analytes.length > 0 && analytes.every((analyte) => testCoversAnalyte(record, analyte) === true)))
  if (matches.length === 0) return { status: 'not_done' }

  const usable = matches
    .filter((record) => isTestResultAvailable(record) && record.adequacy_status !== TEST_ADEQUACY.INSUFFICIENT)
    .sort((a, b) => String(b.result_date).localeCompare(String(a.result_date)))
  if (usable.length > 0) {
    const latest = usable[0]
    const current = getCurrentProgression(patient)
    return {
      status: 'on_file',
      value: null,
      date: latest.result_date,
      sample: { TISSUE: 'tissue', CTDNA: 'blood' }[latest.modality] || null,
      afterProgression: latest.progression_event_id && current
        ? latest.progression_event_id === current.progression_event_id
        : compareWithProgression(latest.collection_date || latest.result_date, current?.event_date),
    }
  }
  if (matches.some(isTestActive)) return { status: 'ordered' }
  const states = matches.map((record) => record.lifecycle_status)
  if (states.some((state) => [TEST_LIFECYCLE.FAILED, TEST_LIFECYCLE.INSUFFICIENT].includes(state))
    || matches.some((record) => record.adequacy_status === TEST_ADEQUACY.INSUFFICIENT)) return { status: 'failed' }
  if (states.every((state) => [TEST_LIFECYCLE.NOT_ORDERED, TEST_LIFECYCLE.CANCELLED].includes(state))) return { status: 'not_done' }
  return { status: TRI_UNKNOWN, need: 'whether the result is back' }
}

// { status: 'not_done' | 'ordered' | 'failed' | 'on_file' | 'unknown', value?, date?, sample?, need? }
export function resultFor(row, patient) {
  const fromPathology = row.alreadyOnFile?.(patient)
  if (fromPathology) return { status: 'on_file', value: fromPathology }
  if (row.structured) {
    const source = sourceOf(patient, 'molecular_tests')
    if (source === HISTORY_SOURCE.INVALID) return { status: TRI_UNKNOWN, need: 'a readable test history' }
    if (source === HISTORY_SOURCE.STRUCTURED) {
      if (disagrees(patient, row.structured.legacyField)) {
        return { status: TRI_UNKNOWN, need: 'test records that agree with each other' }
      }
      return structuredResult(patient, row.structured)
    }
  }
  if (row.field === null) return { status: 'on_file', value: null }

  const answer = patient[row.field]
  if (isUnknown(answer)) return { status: TRI_UNKNOWN, need: 'whether this test has been done' }
  if (['not_done', 'ordered', 'failed'].includes(answer)) return { status: answer }
  return {
    status: 'on_file',
    value: answer === 'on_file' ? null : answer,
    ...(row.field === 'test_esr1' && {
      date: patient.esr1_test_date,
      afterProgression: compareWithProgression(patient.esr1_test_date, patient.latest_progression_date),
    }),
    ...(row.field === 'test_pi3k' && { sample: patient.pi3k_sample }),
  }
}
