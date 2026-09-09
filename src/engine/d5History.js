// D5 data-authority helpers. Resolve trigger signals from structured history when
// present; otherwise keep the legacy booleans. This is not assay selection.

import {
  HISTORY_SOURCE,
  getCurrentProgression,
  getTestsForProgression,
  isTestResultAvailable,
  testCoversAnalyte,
} from '../data/clinicalHistory.js'
import { validateClinicalHistory } from '../data/clinicalHistoryValidation.js'

const D5_LEGACY_FIELDS = new Set([
  'progressing_on_endocrine_therapy',
  'esr1_tested_this_progression',
])

function historySource(patient, key) {
  return patient?.clinical_history_sources?.[key] || HISTORY_SOURCE.ABSENT
}

function coversEsr1(test) {
  return testCoversAnalyte(test, 'ESR1') === true ||
    String(test?.test_id || '').toLowerCase() === 'esr1'
}

export function resolveProgressingOnEndocrineTherapy(patient) {
  if (historySource(patient, 'progression_events') !== HISTORY_SOURCE.STRUCTURED) {
    return patient.progressing_on_endocrine_therapy
  }
  if (!Array.isArray(patient.progression_events) || patient.progression_events.length === 0) {
    return false
  }
  const current = getCurrentProgression(patient)
  if (current?.endocrine_progression === true) return true
  if (current?.endocrine_progression === false) return false
  return 'unknown'
}

export function resolveEsr1TestedThisProgression(patient) {
  if (historySource(patient, 'molecular_tests') !== HISTORY_SOURCE.STRUCTURED) {
    return patient.esr1_tested_this_progression
  }
  const currentId = patient.current_progression_event_id
  if (!currentId) return false
  return getTestsForProgression(patient, currentId).some(
    (test) => coversEsr1(test) && isTestResultAvailable(test),
  )
}

export function d5StructuredHistoryIndeterminate(patient) {
  for (const key of ['progression_events', 'molecular_tests']) {
    if (historySource(patient, key) === HISTORY_SOURCE.INVALID) {
      return { invalid_field: key }
    }
  }

  const validation = validateClinicalHistory(patient)
  const conflict = validation.warnings.find((warning) => {
    if (warning.code === 'LEGACY_STRUCTURED_CONFLICT') {
      return D5_LEGACY_FIELDS.has(warning.legacy_field)
    }
    if (warning.code === 'LEGACY_STRUCTURED_AMBIGUITY') {
      return warning.legacy_fields?.some((field) => D5_LEGACY_FIELDS.has(field))
    }
    return false
  })
  if (!conflict) return null
  return {
    invalid_field: conflict.legacy_field ||
      conflict.legacy_fields.find((field) => D5_LEGACY_FIELDS.has(field)),
  }
}
