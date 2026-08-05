// Structured clinical-history records for future event/specimen/test-aware rules.
// This module is pure and intentionally does not interpret clinical meaning.

export const TEST_LIFECYCLE = Object.freeze({
  NOT_ORDERED: 'NOT_ORDERED',
  ORDERED: 'ORDERED',
  SPECIMEN_PENDING: 'SPECIMEN_PENDING',
  COLLECTED: 'COLLECTED',
  PROCESSING: 'PROCESSING',
  RESULTED: 'RESULTED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  INSUFFICIENT: 'INSUFFICIENT',
  UNKNOWN: 'UNKNOWN',
})

export const SPECIMEN_TYPE = Object.freeze({
  TISSUE: 'TISSUE',
  PLASMA: 'PLASMA',
  BLOOD: 'BLOOD',
  SALIVA: 'SALIVA',
  CYTOLOGY: 'CYTOLOGY',
  OTHER: 'OTHER',
  UNKNOWN: 'UNKNOWN',
})

export const PROGRESSION_STATUS = Object.freeze({
  CURRENT: 'CURRENT',
  HISTORICAL: 'HISTORICAL',
  RESOLVED: 'RESOLVED',
  UNKNOWN: 'UNKNOWN',
})

export const SPECIMEN_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  EXHAUSTED: 'EXHAUSTED',
  DISCARDED: 'DISCARDED',
  UNKNOWN: 'UNKNOWN',
})

export const SPECIMEN_ADEQUACY = Object.freeze({
  ADEQUATE: 'ADEQUATE',
  LIMITED: 'LIMITED',
  EXHAUSTED: 'EXHAUSTED',
  INSUFFICIENT: 'INSUFFICIENT',
  UNKNOWN: 'UNKNOWN',
})

export const TEST_ADEQUACY = Object.freeze({
  ADEQUATE: 'ADEQUATE',
  INSUFFICIENT: 'INSUFFICIENT',
  UNKNOWN: 'UNKNOWN',
})

export const TEST_RESULT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  NO_RESULT: 'NO_RESULT',
  UNKNOWN: 'UNKNOWN',
})

export const HISTORY_SOURCE = Object.freeze({
  STRUCTURED: 'STRUCTURED',
  LEGACY_DERIVED: 'LEGACY_DERIVED',
  ABSENT: 'ABSENT',
  INVALID: 'INVALID',
})

const ACTIVE_LIFECYCLES = new Set([
  TEST_LIFECYCLE.ORDERED,
  TEST_LIFECYCLE.SPECIMEN_PENDING,
  TEST_LIFECYCLE.COLLECTED,
  TEST_LIFECYCLE.PROCESSING,
])

const LIFECYCLE_TRANSITIONS = {
  [TEST_LIFECYCLE.NOT_ORDERED]: new Set([
    TEST_LIFECYCLE.NOT_ORDERED,
    TEST_LIFECYCLE.ORDERED,
    TEST_LIFECYCLE.CANCELLED,
  ]),
  [TEST_LIFECYCLE.ORDERED]: new Set([
    TEST_LIFECYCLE.ORDERED,
    TEST_LIFECYCLE.SPECIMEN_PENDING,
    TEST_LIFECYCLE.COLLECTED,
    TEST_LIFECYCLE.CANCELLED,
  ]),
  [TEST_LIFECYCLE.SPECIMEN_PENDING]: new Set([
    TEST_LIFECYCLE.SPECIMEN_PENDING,
    TEST_LIFECYCLE.COLLECTED,
    TEST_LIFECYCLE.CANCELLED,
    TEST_LIFECYCLE.INSUFFICIENT,
  ]),
  [TEST_LIFECYCLE.COLLECTED]: new Set([
    TEST_LIFECYCLE.COLLECTED,
    TEST_LIFECYCLE.PROCESSING,
    TEST_LIFECYCLE.FAILED,
    TEST_LIFECYCLE.CANCELLED,
    TEST_LIFECYCLE.INSUFFICIENT,
  ]),
  [TEST_LIFECYCLE.PROCESSING]: new Set([
    TEST_LIFECYCLE.PROCESSING,
    TEST_LIFECYCLE.RESULTED,
    TEST_LIFECYCLE.FAILED,
    TEST_LIFECYCLE.CANCELLED,
    TEST_LIFECYCLE.INSUFFICIENT,
  ]),
  [TEST_LIFECYCLE.RESULTED]: new Set([TEST_LIFECYCLE.RESULTED]),
  [TEST_LIFECYCLE.FAILED]: new Set([TEST_LIFECYCLE.FAILED]),
  [TEST_LIFECYCLE.CANCELLED]: new Set([TEST_LIFECYCLE.CANCELLED]),
  [TEST_LIFECYCLE.INSUFFICIENT]: new Set([TEST_LIFECYCLE.INSUFFICIENT]),
  [TEST_LIFECYCLE.UNKNOWN]: new Set(Object.values(TEST_LIFECYCLE)),
}

function hasOwn(record, key) {
  return Object.prototype.hasOwnProperty.call(record || {}, key)
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function recordedHistorySource(patient, key) {
  const value = patient.clinical_history_sources?.[key]
  return Object.values(HISTORY_SOURCE).includes(value) ? value : null
}

function suppliedCollectionSource(patient, key) {
  const recorded = recordedHistorySource(patient, key)
  if (!hasOwn(patient, key)) return null
  if (!Array.isArray(patient[key])) return HISTORY_SOURCE.INVALID
  if (patient[key].length === 0 && recorded) return recorded
  if (
    recorded === HISTORY_SOURCE.LEGACY_DERIVED &&
    patient[key].every((record) => record?.legacy_derived === true)
  ) {
    return HISTORY_SOURCE.LEGACY_DERIVED
  }
  return HISTORY_SOURCE.STRUCTURED
}

function isMissing(value) {
  return value === undefined || value === null || value === '' || value === 'unknown'
}

function nullable(value) {
  return isMissing(value) ? null : value
}

function enumValue(value, fallback = 'UNKNOWN') {
  return isMissing(value) ? fallback : String(value).toUpperCase()
}

function optionalBoolean(value) {
  return value === true || value === false ? value : null
}

function optionalArray(value) {
  if (isMissing(value)) return null
  return Array.isArray(value) ? [...value] : value
}

function normalizeCoverage(coverage) {
  if (isMissing(coverage)) return null
  if (typeof coverage !== 'object' || Array.isArray(coverage)) return coverage
  return {
    ...coverage,
    analytes: optionalArray(coverage.analytes),
    includes_msi: optionalBoolean(coverage.includes_msi),
    includes_tmb: optionalBoolean(coverage.includes_tmb),
    includes_rna_fusions: optionalBoolean(coverage.includes_rna_fusions),
  }
}

export function normalizeProgressionEvent(record = {}) {
  if (!isRecord(record)) return record
  return {
    ...record,
    progression_event_id: nullable(record.progression_event_id),
    event_date: nullable(record.event_date),
    therapy_line: nullable(record.therapy_line),
    progression_type: nullable(record.progression_type),
    sites: optionalArray(record.sites),
    endocrine_progression: optionalBoolean(record.endocrine_progression),
    status: enumValue(record.status),
    legacy_derived: record.legacy_derived === true,
    legacy_source_fields: optionalArray(record.legacy_source_fields),
  }
}

export function normalizeSpecimen(record = {}) {
  if (!isRecord(record)) return record
  return {
    ...record,
    specimen_id: nullable(record.specimen_id),
    collection_date: nullable(record.collection_date),
    specimen_type: enumValue(record.specimen_type),
    anatomical_site: nullable(record.anatomical_site),
    disease_setting: nullable(record.disease_setting),
    tissue_adequacy: enumValue(record.tissue_adequacy),
    archival_block_available: optionalBoolean(record.archival_block_available),
    status: enumValue(record.status),
    legacy_derived: record.legacy_derived === true,
    legacy_source_fields: optionalArray(record.legacy_source_fields),
  }
}

export function normalizeMolecularTest(record = {}) {
  if (!isRecord(record)) return record
  return {
    ...record,
    molecular_test_id: nullable(record.molecular_test_id),
    test_id: nullable(record.test_id),
    order_date: nullable(record.order_date),
    collection_date: nullable(record.collection_date),
    result_date: nullable(record.result_date),
    lifecycle_status: enumValue(record.lifecycle_status),
    specimen_id: nullable(record.specimen_id),
    progression_event_id: nullable(record.progression_event_id),
    modality: enumValue(record.modality),
    analytes: optionalArray(record.analytes),
    panel_version: nullable(record.panel_version),
    adequacy_status: enumValue(record.adequacy_status),
    result_status: enumValue(record.result_status),
    coverage: normalizeCoverage(record.coverage),
    specimen_required: optionalBoolean(record.specimen_required),
    preorder_collection_valid: optionalBoolean(record.preorder_collection_valid),
    legacy_recorded_date: nullable(record.legacy_recorded_date),
    legacy_derived: record.legacy_derived === true,
    legacy_source_fields: optionalArray(record.legacy_source_fields),
  }
}

const LEGACY_SPECIMEN_TYPES = {
  core_biopsy: SPECIMEN_TYPE.TISSUE,
  surgical_excision: SPECIMEN_TYPE.TISSUE,
  fna_cytology: SPECIMEN_TYPE.CYTOLOGY,
}

function deriveLegacySpecimens(patient) {
  const legacyFields = [
    'specimen_type',
    'specimen_date',
    'tissue_adequacy',
    'archival_block_available',
  ]
  if (!legacyFields.some((field) => !isMissing(patient[field]))) return []

  const mappedType = LEGACY_SPECIMEN_TYPES[patient.specimen_type] || SPECIMEN_TYPE.UNKNOWN
  return [normalizeSpecimen({
    specimen_id: null,
    collection_date: nullable(patient.specimen_date),
    specimen_type: mappedType,
    anatomical_site: null,
    disease_setting: nullable(patient.setting),
    tissue_adequacy: patient.tissue_adequacy,
    archival_block_available: patient.archival_block_available,
    status: SPECIMEN_STATUS.UNKNOWN,
    legacy_derived: true,
    legacy_source_fields: legacyFields.filter((field) => !isMissing(patient[field])),
  })]
}

function legacyTestRecord(overrides) {
  return normalizeMolecularTest({
    molecular_test_id: null,
    order_date: null,
    collection_date: null,
    result_date: null,
    lifecycle_status: TEST_LIFECYCLE.UNKNOWN,
    specimen_id: null,
    progression_event_id: null,
    modality: 'UNKNOWN',
    analytes: null,
    panel_version: null,
    adequacy_status: TEST_ADEQUACY.UNKNOWN,
    result_status: TEST_RESULT_STATUS.UNKNOWN,
    coverage: null,
    specimen_required: null,
    preorder_collection_valid: null,
    legacy_derived: true,
    ...overrides,
  })
}

function deriveLegacyMolecularTests(patient) {
  const records = []

  if (!isMissing(patient.recurrence_assay_ordered) && patient.recurrence_assay_ordered !== 'none') {
    records.push(legacyTestRecord({
      test_id: patient.recurrence_assay_ordered,
      lifecycle_status: TEST_LIFECYCLE.ORDERED,
      legacy_source_fields: ['recurrence_assay_ordered'],
    }))
  }

  const somaticModalities = patient.somatic_ngs_done === 'both'
    ? ['TISSUE', 'CTDNA']
    : patient.somatic_ngs_done === 'tissue'
      ? ['TISSUE']
      : patient.somatic_ngs_done === 'ctdna'
        ? ['CTDNA']
        : []
  for (const modality of somaticModalities) {
    records.push(legacyTestRecord({
      test_id: 'somatic_ngs',
      modality,
      legacy_recorded_date: nullable(patient.somatic_ngs_date),
      legacy_source_fields: ['somatic_ngs_done', ...(isMissing(patient.somatic_ngs_date) ? [] : ['somatic_ngs_date'])],
    }))
  }

  if (patient.esr1_tested_this_progression === true) {
    records.push(legacyTestRecord({
      test_id: 'esr1',
      analytes: ['ESR1'],
      legacy_source_fields: ['esr1_tested_this_progression'],
    }))
  }

  return records
}

// Structured collections are authoritative when present. Legacy derivation occurs only
// when the corresponding collection is absent, and never invents identifiers or dates.
export function normalizeClinicalHistory(patient = {}) {
  const source = isRecord(patient) ? patient : {}
  const progressionSource = suppliedCollectionSource(source, 'progression_events')
  const specimenSource = suppliedCollectionSource(source, 'specimens')
  const molecularTestSource = suppliedCollectionSource(source, 'molecular_tests')
  const progressionEvents = hasOwn(source, 'progression_events')
    ? (Array.isArray(source.progression_events)
        ? source.progression_events.map(normalizeProgressionEvent)
        : source.progression_events)
    : []
  const derivedSpecimens = specimenSource === null ? deriveLegacySpecimens(source) : []
  const specimens = hasOwn(source, 'specimens')
    ? (Array.isArray(source.specimens) ? source.specimens.map(normalizeSpecimen) : source.specimens)
    : derivedSpecimens
  const derivedMolecularTests = molecularTestSource === null
    ? deriveLegacyMolecularTests(source)
    : []
  const molecularTests = hasOwn(source, 'molecular_tests')
    ? (Array.isArray(source.molecular_tests)
        ? source.molecular_tests.map(normalizeMolecularTest)
        : source.molecular_tests)
    : derivedMolecularTests

  return {
    progression_events: progressionEvents ?? [],
    current_progression_event_id: nullable(source.current_progression_event_id),
    specimens: specimens ?? [],
    molecular_tests: molecularTests ?? [],
    clinical_history_sources: {
      progression_events: progressionSource || HISTORY_SOURCE.ABSENT,
      specimens: specimenSource || (derivedSpecimens.length
        ? HISTORY_SOURCE.LEGACY_DERIVED
        : HISTORY_SOURCE.ABSENT),
      molecular_tests: molecularTestSource || (derivedMolecularTests.length
        ? HISTORY_SOURCE.LEGACY_DERIVED
        : HISTORY_SOURCE.ABSENT),
    },
  }
}

export function getCurrentProgression(patient = {}) {
  const id = nullable(patient?.current_progression_event_id)
  if (!id || !Array.isArray(patient?.progression_events)) return null
  return patient.progression_events.find((event) => event?.progression_event_id === id) || null
}

export function getTestHistory(patient = {}, testId) {
  if (!Array.isArray(patient?.molecular_tests)) return []
  return patient.molecular_tests.filter((record) => record.test_id === testId)
}

export function getTestsForProgression(patient = {}, progressionEventId) {
  if (!Array.isArray(patient?.molecular_tests)) return []
  return patient.molecular_tests.filter(
    (record) => record.progression_event_id === progressionEventId,
  )
}

export function getTestsForSpecimen(patient = {}, specimenId) {
  if (!Array.isArray(patient?.molecular_tests)) return []
  return patient.molecular_tests.filter((record) => record.specimen_id === specimenId)
}

export function testCoversAnalyte(testRecord = {}, analyte) {
  if (!analyte) return null
  const record = isRecord(testRecord) ? testRecord : {}
  const target = String(analyte).toUpperCase()
  const coverage = record.coverage
  const coverageAnalytes = coverage && Array.isArray(coverage.analytes)
    ? coverage.analytes
    : null
  const directAnalytes = Array.isArray(record.analytes) ? record.analytes : null
  const analytes = coverageAnalytes || directAnalytes

  if (analytes?.some((item) => String(item).toUpperCase() === target)) return true
  if (coverage && typeof coverage === 'object' && !Array.isArray(coverage)) {
    const capability = {
      MSI: coverage.includes_msi,
      TMB: coverage.includes_tmb,
      RNA_FUSIONS: coverage.includes_rna_fusions,
    }[target]
    if (capability === true || capability === false) return capability
  }
  return analytes ? false : null
}

export function isTestActive(testRecord = {}) {
  return ACTIVE_LIFECYCLES.has(testRecord?.lifecycle_status)
}

export function isTestResultAvailable(testRecord = {}) {
  return testRecord?.lifecycle_status === TEST_LIFECYCLE.RESULTED &&
    testRecord?.result_status === TEST_RESULT_STATUS.AVAILABLE &&
    Boolean(testRecord?.result_date)
}

export function canTransitionTestLifecycle(fromStatus, toStatus) {
  return LIFECYCLE_TRANSITIONS[fromStatus]?.has(toStatus) || false
}
