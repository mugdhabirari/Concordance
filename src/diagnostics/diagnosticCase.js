// Canonical Layer 0 model for the breast diagnostic-readiness pathway.
// This module contains data construction and normalization only. It does not
// diagnose, stage, interpret images, or select treatment.

export const DIAGNOSTIC_UNKNOWN = 'UNKNOWN'

export const DIAGNOSTIC_CHECK_STATUS = Object.freeze({
  SATISFIED: 'SATISFIED',
  NEEDS_INFORMATION: 'NEEDS_INFORMATION',
  CONFLICTING: 'CONFLICTING',
  REVIEW_REQUIRED: 'REVIEW_REQUIRED',
  NOT_CONFIRMED: 'NOT_CONFIRMED',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
})

export const BIOMARKER_STATUS = Object.freeze({
  POSITIVE: 'POSITIVE',
  NEGATIVE: 'NEGATIVE',
  LOW_POSITIVE: 'LOW_POSITIVE',
  INDETERMINATE: 'INDETERMINATE',
  NOT_PERFORMED: 'NOT_PERFORMED',
  PENDING: 'PENDING',
  UNKNOWN: DIAGNOSTIC_UNKNOWN,
})

export const CONTROL_STATUS = Object.freeze({
  PRESENT_ACCEPTABLE: 'PRESENT_ACCEPTABLE',
  ABSENT: 'ABSENT',
  UNACCEPTABLE: 'UNACCEPTABLE',
  NOT_REPORTED: 'NOT_REPORTED',
  UNKNOWN: DIAGNOSTIC_UNKNOWN,
})

export const HER2_ISH_RESULT = Object.freeze({
  AMPLIFIED: 'AMPLIFIED',
  NOT_AMPLIFIED: 'NOT_AMPLIFIED',
  INDETERMINATE: 'INDETERMINATE',
  NOT_PERFORMED: 'NOT_PERFORMED',
  PENDING: 'PENDING',
  UNKNOWN: DIAGNOSTIC_UNKNOWN,
})

export const SPECIMEN_ADEQUACY = Object.freeze({
  ADEQUATE: 'ADEQUATE',
  LIMITED: 'LIMITED',
  EXHAUSTED: 'EXHAUSTED',
  INSUFFICIENT: 'INSUFFICIENT',
  UNKNOWN: DIAGNOSTIC_UNKNOWN,
})

const VALID_DIAGNOSIS_STATUS = new Set(['CONFIRMED', 'NOT_CONFIRMED', DIAGNOSTIC_UNKNOWN])
const VALID_DISEASE_TYPES = new Set(['INVASIVE_CARCINOMA', 'DCIS', 'OTHER', DIAGNOSTIC_UNKNOWN])
const VALID_HISTOLOGIES = new Set(['IDC', 'ILC', 'OTHER', DIAGNOSTIC_UNKNOWN])
const VALID_GRADES = new Set(['1', '2', '3', DIAGNOSTIC_UNKNOWN])
const VALID_SPECIMEN_TYPES = new Set(['CORE_BIOPSY', 'EXCISION', 'FNA', 'OTHER', DIAGNOSTIC_UNKNOWN])
const VALID_SOURCE_DOCUMENTS = new Set(['PATHOLOGY_REPORT', 'BIOPSY_REPORT', 'OTHER', DIAGNOSTIC_UNKNOWN])
const VALID_STAGING_STATUS = new Set(['DOCUMENTED', 'PENDING', DIAGNOSTIC_UNKNOWN])
const VALID_STAGING_BASIS = new Set(['CLINICAL', 'PATHOLOGIC', 'UNKNOWN', DIAGNOSTIC_UNKNOWN])
const VALID_STAGE_GROUPS = new Set(['I', 'II', 'III', 'IV', DIAGNOSTIC_UNKNOWN])
const VALID_BIOMARKER_STATUS = new Set(Object.values(BIOMARKER_STATUS))
const VALID_CONTROL_STATUS = new Set(Object.values(CONTROL_STATUS))
const VALID_HER2_ISH = new Set(Object.values(HER2_ISH_RESULT))
const VALID_ADEQUACY = new Set(Object.values(SPECIMEN_ADEQUACY))

const DEFAULT_BIOMARKER = {
  status: DIAGNOSTIC_UNKNOWN,
  percent: DIAGNOSTIC_UNKNOWN,
  method: DIAGNOSTIC_UNKNOWN,
  control_status: DIAGNOSTIC_UNKNOWN,
  ihc_score: DIAGNOSTIC_UNKNOWN,
  ish_result: DIAGNOSTIC_UNKNOWN,
  reported_at: DIAGNOSTIC_UNKNOWN,
  source_document: DIAGNOSTIC_UNKNOWN,
}

const DEFAULT_CASE = {
  case_id: '',
  patient: {
    display_name: '',
    mrn: '',
  },
  diagnosis: {
    primary_site: DIAGNOSTIC_UNKNOWN,
    status: DIAGNOSTIC_UNKNOWN,
    disease_type: DIAGNOSTIC_UNKNOWN,
    histology: DIAGNOSTIC_UNKNOWN,
    invasive: DIAGNOSTIC_UNKNOWN,
    grade: DIAGNOSTIC_UNKNOWN,
  },
  specimen: {
    specimen_id: DIAGNOSTIC_UNKNOWN,
    type: DIAGNOSTIC_UNKNOWN,
    collection_date: DIAGNOSTIC_UNKNOWN,
    report_id: DIAGNOSTIC_UNKNOWN,
    report_date: DIAGNOSTIC_UNKNOWN,
    adequacy: DIAGNOSTIC_UNKNOWN,
    archival_block_available: DIAGNOSTIC_UNKNOWN,
    source_document: DIAGNOSTIC_UNKNOWN,
  },
  biomarkers: {
    er: { ...DEFAULT_BIOMARKER },
    pr: { ...DEFAULT_BIOMARKER },
    her2: { ...DEFAULT_BIOMARKER },
  },
  staging: {
    status: DIAGNOSTIC_UNKNOWN,
    stage_group: DIAGNOSTIC_UNKNOWN,
    t_category: DIAGNOSTIC_UNKNOWN,
    n_category: DIAGNOSTIC_UNKNOWN,
    m_category: DIAGNOSTIC_UNKNOWN,
    basis: DIAGNOSTIC_UNKNOWN,
    assessed_at: DIAGNOSTIC_UNKNOWN,
  },
  evidence: [],
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function clone(value) {
  if (Array.isArray(value)) return value.map(clone)
  if (!isRecord(value)) return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)]))
}

function merge(base, override) {
  if (!isRecord(base)) return clone(override)
  const result = clone(base)
  if (!isRecord(override)) return result
  for (const [key, value] of Object.entries(override)) {
    result[key] = isRecord(value) && isRecord(result[key]) ? merge(result[key], value) : clone(value)
  }
  return result
}

function valueOrUnknown(value) {
  return value === null || value === undefined || value === '' ? DIAGNOSTIC_UNKNOWN : value
}

function enumOrUnknown(value, allowed) {
  const normalized = valueOrUnknown(value)
  return allowed.has(normalized) ? normalized : DIAGNOSTIC_UNKNOWN
}

function optionalValue(value) {
  return value === null || value === undefined || value === '' ? DIAGNOSTIC_UNKNOWN : value
}

function normalizePrimarySite(value) {
  const normalized = valueOrUnknown(value)
  if (normalized === DIAGNOSTIC_UNKNOWN) return DIAGNOSTIC_UNKNOWN
  return typeof normalized === 'string' ? normalized.toUpperCase() : DIAGNOSTIC_UNKNOWN
}

function normalizeBiomarker(raw = {}) {
  const value = merge(DEFAULT_BIOMARKER, raw)
  return {
    ...value,
    status: enumOrUnknown(value.status, VALID_BIOMARKER_STATUS),
    percent: optionalValue(value.percent),
    method: optionalValue(value.method),
    control_status: enumOrUnknown(value.control_status, VALID_CONTROL_STATUS),
    ihc_score: optionalValue(value.ihc_score),
    ish_result: enumOrUnknown(value.ish_result, VALID_HER2_ISH),
    reported_at: optionalValue(value.reported_at),
    source_document: optionalValue(value.source_document),
  }
}

export function createDiagnosticCase(overrides = {}) {
  const value = merge(DEFAULT_CASE, overrides)
  return {
    ...value,
    case_id: typeof value.case_id === 'string' ? value.case_id : '',
    patient: {
      display_name: typeof value.patient.display_name === 'string' ? value.patient.display_name : '',
      mrn: typeof value.patient.mrn === 'string' ? value.patient.mrn : '',
    },
    diagnosis: {
      ...value.diagnosis,
      primary_site: normalizePrimarySite(value.diagnosis.primary_site),
      status: enumOrUnknown(value.diagnosis.status, VALID_DIAGNOSIS_STATUS),
      disease_type: enumOrUnknown(value.diagnosis.disease_type, VALID_DISEASE_TYPES),
      histology: enumOrUnknown(value.diagnosis.histology, VALID_HISTOLOGIES),
      invasive: value.diagnosis.invasive === true || value.diagnosis.invasive === false
        ? value.diagnosis.invasive
        : DIAGNOSTIC_UNKNOWN,
      grade: enumOrUnknown(value.diagnosis.grade, VALID_GRADES),
    },
    specimen: {
      ...value.specimen,
      specimen_id: optionalValue(value.specimen.specimen_id),
      type: enumOrUnknown(value.specimen.type, VALID_SPECIMEN_TYPES),
      collection_date: optionalValue(value.specimen.collection_date),
      report_id: optionalValue(value.specimen.report_id),
      report_date: optionalValue(value.specimen.report_date),
      adequacy: enumOrUnknown(value.specimen.adequacy, VALID_ADEQUACY),
      archival_block_available: value.specimen.archival_block_available === true || value.specimen.archival_block_available === false
        ? value.specimen.archival_block_available
        : DIAGNOSTIC_UNKNOWN,
      source_document: enumOrUnknown(value.specimen.source_document, VALID_SOURCE_DOCUMENTS),
    },
    biomarkers: {
      er: normalizeBiomarker(value.biomarkers.er),
      pr: normalizeBiomarker(value.biomarkers.pr),
      her2: normalizeBiomarker(value.biomarkers.her2),
    },
    staging: {
      ...value.staging,
      status: enumOrUnknown(value.staging.status, VALID_STAGING_STATUS),
      stage_group: enumOrUnknown(value.staging.stage_group, VALID_STAGE_GROUPS),
      t_category: optionalValue(value.staging.t_category),
      n_category: optionalValue(value.staging.n_category),
      m_category: optionalValue(value.staging.m_category),
      basis: enumOrUnknown(value.staging.basis, VALID_STAGING_BASIS),
      assessed_at: optionalValue(value.staging.assessed_at),
    },
    evidence: Array.isArray(value.evidence) ? clone(value.evidence) : [],
  }
}

export function normalizeDiagnosticCase(value = {}) {
  return createDiagnosticCase(value)
}

export function isDiagnosticUnknown(value) {
  return value === DIAGNOSTIC_UNKNOWN || value === null || value === undefined || value === ''
}

export const DIAGNOSTIC_MODEL_DEFAULTS = clone(DEFAULT_CASE)
