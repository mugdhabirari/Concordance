import {
  HISTORY_SOURCE,
  PROGRESSION_STATUS,
  SPECIMEN_ADEQUACY,
  SPECIMEN_STATUS,
  SPECIMEN_TYPE,
  TEST_ADEQUACY,
  TEST_LIFECYCLE,
  TEST_RESULT_STATUS,
  isTestResultAvailable,
} from './clinicalHistory.js'

const VALID_LIFECYCLES = new Set(Object.values(TEST_LIFECYCLE))
const VALID_PROGRESSION_STATUSES = new Set(Object.values(PROGRESSION_STATUS))
const VALID_SPECIMEN_STATUSES = new Set(Object.values(SPECIMEN_STATUS))
const VALID_SPECIMEN_TYPES = new Set(Object.values(SPECIMEN_TYPE))
const VALID_SPECIMEN_ADEQUACY = new Set(Object.values(SPECIMEN_ADEQUACY))
const VALID_ADEQUACY_STATUSES = new Set(Object.values(TEST_ADEQUACY))
const VALID_RESULT_STATUSES = new Set(Object.values(TEST_RESULT_STATUS))
const VALID_HISTORY_SOURCES = new Set(Object.values(HISTORY_SOURCE))

const LEGACY_SPECIMEN_TYPES = {
  core_biopsy: SPECIMEN_TYPE.TISSUE,
  surgical_excision: SPECIMEN_TYPE.TISSUE,
  fna_cytology: SPECIMEN_TYPE.CYTOLOGY,
}

function issue(code, entityType, entityId, message) {
  return { code, entity_type: entityType, entity_id: entityId ?? null, message }
}

function hasOwn(record, key) {
  return Object.prototype.hasOwnProperty.call(record || {}, key)
}

function isKnownLegacyValue(value) {
  return value !== undefined && value !== null && value !== '' && value !== 'unknown'
}

function historySource(patient, key) {
  const recorded = patient?.clinical_history_sources?.[key]
  if (!hasOwn(patient, key)) return HISTORY_SOURCE.ABSENT
  if (!Array.isArray(patient[key])) return HISTORY_SOURCE.INVALID
  if (patient[key].length === 0 && VALID_HISTORY_SOURCES.has(recorded)) return recorded
  if (
    recorded === HISTORY_SOURCE.LEGACY_DERIVED &&
    patient[key].every((record) => record?.legacy_derived === true)
  ) {
    return HISTORY_SOURCE.LEGACY_DERIVED
  }
  return HISTORY_SOURCE.STRUCTURED
}

function conflictWarning(legacyField, structuredCollection, message) {
  return {
    ...issue('LEGACY_STRUCTURED_CONFLICT', 'patient', null, message),
    legacy_field: legacyField,
    structured_collection: structuredCollection,
  }
}

function ambiguityWarning(legacyFields, structuredCollection, message) {
  return {
    ...issue('LEGACY_STRUCTURED_AMBIGUITY', 'patient', null, message),
    legacy_fields: legacyFields,
    structured_collection: structuredCollection,
  }
}

function validateHistorySources(patient, errors) {
  const recorded = patient?.clinical_history_sources
  if (recorded === undefined || recorded === null) return
  if (typeof recorded !== 'object' || Array.isArray(recorded)) {
    errors.push(issue(
      'INVALID_HISTORY_SOURCES',
      'patient',
      null,
      'clinical_history_sources must be an object when provided.',
    ))
    return
  }
  for (const key of ['progression_events', 'specimens', 'molecular_tests']) {
    if (!VALID_HISTORY_SOURCES.has(recorded[key])) {
      errors.push(issue(
        'INVALID_HISTORY_SOURCE',
        'patient',
        null,
        `clinical_history_sources.${key} has invalid value ${String(recorded[key])}.`,
      ))
    }
    if (
      recorded[key] === HISTORY_SOURCE.ABSENT &&
      Array.isArray(patient[key]) &&
      patient[key].length > 0
    ) {
      errors.push(issue(
        'HISTORY_SOURCE_MISMATCH',
        'patient',
        null,
        `clinical_history_sources.${key} cannot be ABSENT when records are present.`,
      ))
    }
    if (
      recorded[key] === HISTORY_SOURCE.LEGACY_DERIVED &&
      Array.isArray(patient[key]) &&
      patient[key].some((record) => record?.legacy_derived !== true)
    ) {
      errors.push(issue(
        'HISTORY_SOURCE_MISMATCH',
        'patient',
        null,
        `clinical_history_sources.${key} cannot be LEGACY_DERIVED when a structured record is present.`,
      ))
    }
  }
}

function validateLegacyProgressionConflict(patient, progressionEvents, warnings) {
  if (historySource(patient, 'progression_events') !== HISTORY_SOURCE.STRUCTURED) return
  const legacyValue = patient?.progressing_on_endocrine_therapy
  if (legacyValue !== true && legacyValue !== false) return

  const currentId = patient.current_progression_event_id
  const current = progressionEvents.find((event) => event.progression_event_id === currentId)
  if (current && (current.endocrine_progression === true || current.endocrine_progression === false)) {
    if (current.endocrine_progression !== legacyValue) {
      warnings.push(conflictWarning(
        'progressing_on_endocrine_therapy',
        'progression_events',
        'Legacy endocrine-progression value conflicts with the structured current progression event.',
      ))
    }
    return
  }

  if (progressionEvents.length === 0) {
    if (legacyValue === true) {
      warnings.push(conflictWarning(
        'progressing_on_endocrine_therapy',
        'progression_events',
        'Legacy endocrine-progression value is true while authoritative progression history is empty.',
      ))
    }
  } else {
    warnings.push(ambiguityWarning(
      ['progressing_on_endocrine_therapy'],
      'progression_events',
      'Legacy endocrine-progression value cannot be reconciled because no explicit current structured event supplies the corresponding value.',
    ))
  }
}

function validateLegacySpecimenConflict(patient, specimens, warnings) {
  if (historySource(patient, 'specimens') !== HISTORY_SOURCE.STRUCTURED) return
  const legacyFields = [
    'specimen_type',
    'specimen_date',
    'tissue_adequacy',
    'archival_block_available',
  ].filter((field) => isKnownLegacyValue(patient?.[field]))
  if (legacyFields.length === 0) return

  if (specimens.length === 0) {
    warnings.push(conflictWarning(
      legacyFields.join(','),
      'specimens',
      'Legacy specimen data is present while authoritative structured specimen history is empty.',
    ))
    return
  }
  if (specimens.length > 1) {
    warnings.push(ambiguityWarning(
      legacyFields,
      'specimens',
      'Global legacy specimen fields cannot be mapped safely to one of multiple structured specimens.',
    ))
    return
  }

  const specimen = specimens[0]
  const comparisons = [
    ['specimen_type', LEGACY_SPECIMEN_TYPES[patient.specimen_type], specimen.specimen_type],
    ['specimen_date', patient.specimen_date, specimen.collection_date],
    ['tissue_adequacy', String(patient.tissue_adequacy).toUpperCase(), specimen.tissue_adequacy],
    ['archival_block_available', patient.archival_block_available, specimen.archival_block_available],
  ]
  for (const [field, legacyValue, structuredValue] of comparisons) {
    if (!legacyFields.includes(field) || legacyValue === undefined || structuredValue === null) continue
    if (legacyValue !== structuredValue) {
      warnings.push(conflictWarning(
        field,
        'specimens',
        `Legacy ${field} conflicts with the single structured specimen record.`,
      ))
    }
  }
}

function isEsr1Record(record) {
  if (String(record.test_id).toLowerCase() === 'esr1') return true
  if (Array.isArray(record.analytes)) {
    return record.analytes.some((analyte) => String(analyte).toUpperCase() === 'ESR1')
  }
  return Array.isArray(record.coverage?.analytes) &&
    record.coverage.analytes.some((analyte) => String(analyte).toUpperCase() === 'ESR1')
}

function validateLegacyTestConflict(patient, molecularTests, warnings) {
  if (historySource(patient, 'molecular_tests') !== HISTORY_SOURCE.STRUCTURED) return

  const legacyEsr1 = patient?.esr1_tested_this_progression
  if (legacyEsr1 === true || legacyEsr1 === false) {
    const currentId = patient.current_progression_event_id
    if (!currentId) {
      if (molecularTests.some(isEsr1Record)) {
        warnings.push(ambiguityWarning(
          ['esr1_tested_this_progression'],
          'molecular_tests',
          'Legacy ESR1 status cannot be reconciled because no current progression identifier is available.',
        ))
      } else if (legacyEsr1 === true) {
        warnings.push(conflictWarning(
          'esr1_tested_this_progression',
          'molecular_tests',
          'Legacy ESR1 status is true while authoritative molecular-test history contains no ESR1 record.',
        ))
      }
    } else {
      const hasCurrentEsr1Result = molecularTests.some(
        (record) => record.progression_event_id === currentId &&
          isEsr1Record(record) &&
          isTestResultAvailable(record),
      )
      if (hasCurrentEsr1Result !== legacyEsr1) {
        warnings.push(conflictWarning(
          'esr1_tested_this_progression',
          'molecular_tests',
          'Legacy ESR1 status conflicts with ESR1 records linked to the current structured progression.',
        ))
      }
    }
  }

  const legacySomatic = patient?.somatic_ngs_done
  if (isKnownLegacyValue(legacySomatic)) {
    const modalities = new Set(molecularTests
      .filter((record) => String(record.test_id).toLowerCase() === 'somatic_ngs' &&
        isTestResultAvailable(record))
      .map((record) => record.modality))
    const expected = legacySomatic === 'both'
      ? ['TISSUE', 'CTDNA']
      : legacySomatic === 'tissue'
        ? ['TISSUE']
        : legacySomatic === 'ctdna'
          ? ['CTDNA']
          : []
    const conflicts = legacySomatic === 'none'
      ? modalities.size > 0
      : expected.some((modality) => !modalities.has(modality))
    if (conflicts) {
      warnings.push(conflictWarning(
        'somatic_ngs_done',
        'molecular_tests',
        'Legacy somatic-NGS modality conflicts with authoritative molecular-test history.',
      ))
    }
  }
}

function collection(patient, key, entityType, errors) {
  const value = patient?.[key]
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) {
    errors.push(issue(
      'INVALID_COLLECTION',
      key,
      null,
      `${key} must be an array.`,
    ))
    return []
  }
  return value.filter((record, index) => {
    if (record !== null && typeof record === 'object' && !Array.isArray(record)) return true
    errors.push(issue(
      'INVALID_RECORD',
      entityType,
      null,
      `${key}[${index}] must be an object.`,
    ))
    return false
  })
}

function collectIds(records, idKey, entityType, errors, warnings) {
  const ids = new Set()
  for (const record of records) {
    const id = record?.[idKey]
    if (id === undefined || id === null || id === '') {
      const target = record?.legacy_derived === true ? warnings : errors
      target.push(issue(
        record?.legacy_derived === true ? 'LEGACY_RECORD_WITHOUT_ID' : 'MISSING_RECORD_ID',
        entityType,
        null,
        `${entityType} record is missing ${idKey}.`,
      ))
      continue
    }
    if (typeof id !== 'string') {
      errors.push(issue(
        'INVALID_RECORD_ID',
        entityType,
        id,
        `${entityType} ${idKey} must be a string.`,
      ))
      continue
    }
    if (ids.has(id)) {
      errors.push(issue(
        'DUPLICATE_RECORD_ID',
        entityType,
        id,
        `Duplicate ${entityType} id: ${id}.`,
      ))
    } else {
      ids.add(id)
    }
  }
  return ids
}

function dateValue(value, field, entityType, entityId, errors) {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') {
    errors.push(issue(
      'INVALID_DATE',
      entityType,
      entityId,
      `${entityType} ${entityId || ''} ${field} must be a date string.`,
    ))
    return null
  }
  const parsed = Date.parse(value)
  if (Number.isNaN(parsed)) {
    errors.push(issue(
      'INVALID_DATE',
      entityType,
      entityId,
      `${entityType} ${entityId || ''} has invalid ${field}: ${value}.`,
    ))
    return null
  }
  return parsed
}

function validateAnalytes(analytes, entityId, path, errors) {
  if (analytes === undefined || analytes === null) return
  if (!Array.isArray(analytes)) {
    errors.push(issue(
      'INVALID_ANALYTE_LIST',
      'molecular_test',
      entityId,
      `${path} must be an array when provided.`,
    ))
    return
  }
  const seen = new Set()
  for (const analyte of analytes) {
    if (typeof analyte !== 'string' || analyte.trim() === '') {
      errors.push(issue(
        'INVALID_ANALYTE',
        'molecular_test',
        entityId,
        `${path} contains a non-string or empty analyte.`,
      ))
      continue
    }
    const canonical = analyte.trim().toUpperCase()
    if (seen.has(canonical)) {
      errors.push(issue(
        'DUPLICATE_ANALYTE',
        'molecular_test',
        entityId,
        `${path} contains duplicate analyte ${analyte}.`,
      ))
    } else {
      seen.add(canonical)
    }
  }
}

function validateCoverage(coverage, entityId, errors) {
  if (coverage === undefined || coverage === null) return
  if (typeof coverage !== 'object' || Array.isArray(coverage)) {
    errors.push(issue(
      'INVALID_PANEL_COVERAGE',
      'molecular_test',
      entityId,
      'coverage must be an object when provided.',
    ))
    return
  }
  validateAnalytes(coverage.analytes, entityId, 'coverage.analytes', errors)
  for (const flag of ['includes_msi', 'includes_tmb', 'includes_rna_fusions']) {
    const value = coverage[flag]
    if (value !== undefined && value !== null && value !== true && value !== false) {
      errors.push(issue(
        'INVALID_PANEL_COVERAGE',
        'molecular_test',
        entityId,
        `coverage.${flag} must be boolean or null.`,
      ))
    }
  }
}

function validateLifecycleConsistency(record, errors, warnings) {
  const id = record.molecular_test_id
  const lifecycle = record.lifecycle_status
  const adequacy = record.adequacy_status
  const resultStatus = record.result_status

  if (lifecycle === TEST_LIFECYCLE.RESULTED && !record.result_date) {
    errors.push(issue(
      'RESULTED_WITHOUT_RESULT_DATE',
      'molecular_test',
      id,
      `Resulted test ${id || '(unidentified)'} must have result_date.`,
    ))
  }
  if (lifecycle === TEST_LIFECYCLE.RESULTED && adequacy === TEST_ADEQUACY.INSUFFICIENT) {
    errors.push(issue(
      'CONTRADICTORY_LIFECYCLE_ADEQUACY',
      'molecular_test',
      id,
      `Resulted test ${id || '(unidentified)'} cannot be marked insufficient.`,
    ))
  }
  if (lifecycle === TEST_LIFECYCLE.INSUFFICIENT && adequacy === TEST_ADEQUACY.ADEQUATE) {
    errors.push(issue(
      'CONTRADICTORY_LIFECYCLE_ADEQUACY',
      'molecular_test',
      id,
      `Insufficient test ${id || '(unidentified)'} cannot be marked adequate.`,
    ))
  }
  if (lifecycle === TEST_LIFECYCLE.RESULTED && resultStatus === TEST_RESULT_STATUS.NO_RESULT) {
    errors.push(issue(
      'CONTRADICTORY_LIFECYCLE_RESULT',
      'molecular_test',
      id,
      `Resulted test ${id || '(unidentified)'} cannot have NO_RESULT status.`,
    ))
  }
  if (
    [TEST_LIFECYCLE.FAILED, TEST_LIFECYCLE.CANCELLED, TEST_LIFECYCLE.INSUFFICIENT].includes(lifecycle) &&
    resultStatus === TEST_RESULT_STATUS.AVAILABLE
  ) {
    errors.push(issue(
      'CONTRADICTORY_LIFECYCLE_RESULT',
      'molecular_test',
      id,
      `${lifecycle} test ${id || '(unidentified)'} cannot have an available result.`,
    ))
  }
  if (lifecycle === TEST_LIFECYCLE.CANCELLED && record.result_date) {
    errors.push(issue(
      'CONTRADICTORY_LIFECYCLE_RESULT',
      'molecular_test',
      id,
      `Cancelled test ${id || '(unidentified)'} cannot have result_date.`,
    ))
  }
  if (record.result_date && lifecycle !== TEST_LIFECYCLE.RESULTED) {
    warnings.push(issue(
      'RESULT_DATE_WITH_NONRESULTED_LIFECYCLE',
      'molecular_test',
      id,
      `Test ${id || '(unidentified)'} has result_date but lifecycle is ${lifecycle}.`,
    ))
  }
}

// Pure validation only: this function never normalizes, mutates, or evaluates decisions.
export function validateClinicalHistory(patient = {}) {
  const errors = []
  const warnings = []
  validateHistorySources(patient, errors)
  const progressionEvents = collection(patient, 'progression_events', 'progression_event', errors)
  const specimens = collection(patient, 'specimens', 'specimen', errors)
  const molecularTests = collection(patient, 'molecular_tests', 'molecular_test', errors)

  for (const key of ['progression_events', 'specimens', 'molecular_tests']) {
    if (historySource(patient, key) === HISTORY_SOURCE.INVALID) {
      errors.push(issue(
        'INVALID_STRUCTURED_HISTORY',
        'patient',
        null,
        `${key} was supplied in an invalid form; legacy fallback is disabled.`,
      ))
    }
  }

  const progressionIds = collectIds(
    progressionEvents,
    'progression_event_id',
    'progression_event',
    errors,
    warnings,
  )
  const specimenIds = collectIds(specimens, 'specimen_id', 'specimen', errors, warnings)
  collectIds(molecularTests, 'molecular_test_id', 'molecular_test', errors, warnings)

  if (
    patient?.current_progression_event_id !== undefined &&
    patient?.current_progression_event_id !== null &&
    patient?.current_progression_event_id !== '' &&
    !progressionIds.has(patient.current_progression_event_id)
  ) {
    errors.push(issue(
      'MISSING_CURRENT_PROGRESSION_REFERENCE',
      'patient',
      null,
      `Current progression ${patient.current_progression_event_id} does not exist.`,
    ))
  }

  for (const event of progressionEvents) {
    if (!VALID_PROGRESSION_STATUSES.has(event.status)) {
      errors.push(issue(
        'INVALID_PROGRESSION_STATUS',
        'progression_event',
        event.progression_event_id,
        `Progression event has invalid status ${String(event.status)}.`,
      ))
    }
    dateValue(event.event_date, 'event_date', 'progression_event', event.progression_event_id, errors)
  }

  for (const specimen of specimens) {
    if (!VALID_SPECIMEN_TYPES.has(specimen.specimen_type)) {
      errors.push(issue(
        'INVALID_SPECIMEN_TYPE',
        'specimen',
        specimen.specimen_id,
        `Specimen has invalid type ${String(specimen.specimen_type)}.`,
      ))
    }
    if (!VALID_SPECIMEN_STATUSES.has(specimen.status)) {
      errors.push(issue(
        'INVALID_SPECIMEN_STATUS',
        'specimen',
        specimen.specimen_id,
        `Specimen has invalid status ${String(specimen.status)}.`,
      ))
    }
    if (!VALID_SPECIMEN_ADEQUACY.has(specimen.tissue_adequacy)) {
      errors.push(issue(
        'INVALID_SPECIMEN_ADEQUACY',
        'specimen',
        specimen.specimen_id,
        `Specimen has invalid tissue adequacy ${String(specimen.tissue_adequacy)}.`,
      ))
    }
    dateValue(specimen.collection_date, 'collection_date', 'specimen', specimen.specimen_id, errors)
  }

  for (const test of molecularTests) {
    const id = test.molecular_test_id
    if (!VALID_LIFECYCLES.has(test.lifecycle_status)) {
      errors.push(issue(
        'INVALID_LIFECYCLE_STATUS',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} has invalid lifecycle ${String(test.lifecycle_status)}.`,
      ))
    }
    if (!VALID_ADEQUACY_STATUSES.has(test.adequacy_status)) {
      errors.push(issue(
        'INVALID_ADEQUACY_STATUS',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} has invalid adequacy ${String(test.adequacy_status)}.`,
      ))
    }
    if (!VALID_RESULT_STATUSES.has(test.result_status)) {
      errors.push(issue(
        'INVALID_RESULT_STATUS',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} has invalid result status ${String(test.result_status)}.`,
      ))
    }

    if (test.specimen_id && !specimenIds.has(test.specimen_id)) {
      errors.push(issue(
        'MISSING_SPECIMEN_REFERENCE',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} references missing specimen ${test.specimen_id}.`,
      ))
    }
    if (test.progression_event_id && !progressionIds.has(test.progression_event_id)) {
      errors.push(issue(
        'MISSING_PROGRESSION_REFERENCE',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} references missing progression ${test.progression_event_id}.`,
      ))
    }
    if (test.specimen_required === true && !test.specimen_id) {
      errors.push(issue(
        'SPECIMEN_REFERENCE_REQUIRED',
        'molecular_test',
        id,
        `Specimen-dependent test ${id || '(unidentified)'} has no specimen reference.`,
      ))
    }

    const orderDate = dateValue(test.order_date, 'order_date', 'molecular_test', id, errors)
    const collectionDate = dateValue(test.collection_date, 'collection_date', 'molecular_test', id, errors)
    const resultDate = dateValue(test.result_date, 'result_date', 'molecular_test', id, errors)

    if (orderDate !== null && resultDate !== null && resultDate < orderDate) {
      errors.push(issue(
        'RESULT_BEFORE_ORDER',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} result_date precedes order_date.`,
      ))
    }
    if (collectionDate !== null && resultDate !== null && resultDate < collectionDate) {
      errors.push(issue(
        'RESULT_BEFORE_COLLECTION',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} result_date precedes collection_date.`,
      ))
    }
    if (orderDate !== null && collectionDate !== null && collectionDate < orderDate) {
      const target = test.preorder_collection_valid === false ? errors : warnings
      target.push(issue(
        test.preorder_collection_valid === false
          ? 'COLLECTION_BEFORE_ORDER'
          : 'PREORDER_COLLECTION_REQUIRES_REVIEW',
        'molecular_test',
        id,
        `Test ${id || '(unidentified)'} collection_date precedes order_date.`,
      ))
    }

    validateAnalytes(test.analytes, id, 'analytes', errors)
    validateCoverage(test.coverage, id, errors)
    validateLifecycleConsistency(test, errors, warnings)
  }

  validateLegacyProgressionConflict(patient, progressionEvents, warnings)
  validateLegacySpecimenConflict(patient, specimens, warnings)
  validateLegacyTestConflict(patient, molecularTests, warnings)

  return { valid: errors.length === 0, errors, warnings }
}
