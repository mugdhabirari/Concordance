// Pure adapter for the local breast diagnostic-readiness demo.
// It accepts only the explicit local FHIR profile used by Concordance. It never
// calls a FHIR server, derives stage, or converts unsupported values into a
// clinically meaningful alternative.

import {
  BIOMARKER_STATUS,
  DIAGNOSTIC_UNKNOWN,
  createDiagnosticCase,
} from '../diagnostics/diagnosticCase.js'

export const DIAGNOSTIC_DEMO_SYSTEM = 'https://concordance.local/fhir/diagnostic-demo'

const BIOMARKER_CODES = {
  'er-profile': 'er',
  'pr-profile': 'pr',
  'her2-profile': 'her2',
}

const OBSERVED_BIOMARKER_STATUSES = new Set(Object.values(BIOMARKER_STATUS))

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function localCode(value) {
  if (!isRecord(value) || !Array.isArray(value.coding)) return null
  const match = value.coding.find(
    (coding) => coding?.system === DIAGNOSTIC_DEMO_SYSTEM && typeof coding.code === 'string',
  )
  return match?.code || null
}

function extensionName(url) {
  if (typeof url !== 'string') return null
  const marker = `${DIAGNOSTIC_DEMO_SYSTEM}/extension/`
  return url.startsWith(marker) ? url.slice(marker.length) : null
}

function extensionValue(extension) {
  if (!isRecord(extension)) return null
  for (const type of ['Boolean', 'Integer', 'Decimal', 'DateTime', 'String', 'Code']) {
    const key = `value${type}`
    if (Object.prototype.hasOwnProperty.call(extension, key)) return extension[key]
  }
  if (Object.prototype.hasOwnProperty.call(extension, 'valueCodeableConcept')) {
    return localCode(extension.valueCodeableConcept)
  }
  return null
}

function extensionMap(resource) {
  const result = {}
  if (!Array.isArray(resource?.extension)) return result
  for (const extension of resource.extension) {
    const name = extensionName(extension?.url)
    const value = extensionValue(extension)
    if (name && value !== null && value !== undefined) result[name] = value
  }
  return result
}

function observationValue(resource) {
  if (Object.prototype.hasOwnProperty.call(resource, 'valueBoolean')) return resource.valueBoolean
  if (Object.prototype.hasOwnProperty.call(resource, 'valueInteger')) return resource.valueInteger
  if (Object.prototype.hasOwnProperty.call(resource, 'valueDecimal')) return resource.valueDecimal
  if (Object.prototype.hasOwnProperty.call(resource, 'valueDateTime')) return resource.valueDateTime
  if (Object.prototype.hasOwnProperty.call(resource, 'valueString')) return resource.valueString
  if (Object.prototype.hasOwnProperty.call(resource, 'valueCode')) return resource.valueCode
  return localCode(resource.valueCodeableConcept)
}

function patientName(resource) {
  const name = Array.isArray(resource?.name) ? resource.name.find(isRecord) : null
  if (!name) return ''
  if (typeof name.text === 'string' && name.text.trim()) return name.text.trim()
  return [...(Array.isArray(name.given) ? name.given : []), name.family]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' ')
}

function patientMrn(resource) {
  const identifiers = Array.isArray(resource?.identifier) ? resource.identifier : []
  return identifiers.find((identifier) => localCode(identifier?.type) === 'mrn')?.value || ''
}

function bundleResources(bundle) {
  if (!isRecord(bundle) || bundle.resourceType !== 'Bundle' || !Array.isArray(bundle.entry)) {
    throw new TypeError('Expected a FHIR Bundle with an entry array')
  }
  const resources = bundle.entry.map((entry) => entry?.resource).filter(isRecord)
  if (!resources.some((resource) => resource.resourceType === 'Patient')) {
    throw new TypeError('FHIR Bundle must contain a Patient resource')
  }
  return resources
}

function resourceEvidence(resource, mappingStatus = 'MAPPED', extra = {}) {
  return {
    evidence_id: `FHIR-${resource.resourceType}-${resource.id || 'anonymous'}`,
    resource_type: resource.resourceType,
    resource_id: resource.id || null,
    mapping_status: mappingStatus,
    ...extra,
  }
}

function conditionValues(resource) {
  const verification = localCode(resource.verificationStatus)
  const extensions = extensionMap(resource)
  return {
    status: verification === 'confirmed'
      ? 'CONFIRMED'
      : verification === 'refuted'
        ? 'NOT_CONFIRMED'
        : DIAGNOSTIC_UNKNOWN,
    primary_site: extensions.primary_site ?? DIAGNOSTIC_UNKNOWN,
    disease_type: extensions.disease_type ?? DIAGNOSTIC_UNKNOWN,
    histology: extensions.histology ?? DIAGNOSTIC_UNKNOWN,
    invasive: typeof extensions.invasive === 'boolean' ? extensions.invasive : DIAGNOSTIC_UNKNOWN,
    grade: extensions.grade ?? DIAGNOSTIC_UNKNOWN,
  }
}

function specimenValues(resource) {
  const extensions = extensionMap(resource)
  return {
    specimen_id: resource.id || DIAGNOSTIC_UNKNOWN,
    type: localCode(resource.type) || DIAGNOSTIC_UNKNOWN,
    collection_date: resource.collection?.collectedDateTime || DIAGNOSTIC_UNKNOWN,
    adequacy: extensions.adequacy ?? DIAGNOSTIC_UNKNOWN,
    archival_block_available: typeof extensions.archival_block_available === 'boolean'
      ? extensions.archival_block_available
      : DIAGNOSTIC_UNKNOWN,
    source_document: extensions.source_document ?? DIAGNOSTIC_UNKNOWN,
  }
}

function reportValues(resource) {
  return {
    report_id: resource.id || DIAGNOSTIC_UNKNOWN,
    report_date: resource.effectiveDateTime || DIAGNOSTIC_UNKNOWN,
    specimen_reference: resource.specimen?.[0]?.reference || null,
  }
}

function biomarkerValues(resource, code) {
  const extensions = extensionMap(resource)
  const rawStatus = observationValue(resource)
  const status = OBSERVED_BIOMARKER_STATUSES.has(rawStatus) ? rawStatus : DIAGNOSTIC_UNKNOWN
  return {
    biomarker: code,
    value: {
      status,
      percent: extensions.percent ?? DIAGNOSTIC_UNKNOWN,
      method: extensions.method ?? DIAGNOSTIC_UNKNOWN,
      control_status: extensions.control_status ?? DIAGNOSTIC_UNKNOWN,
      ihc_score: extensions.ihc_score ?? DIAGNOSTIC_UNKNOWN,
      ish_result: extensions.ish_result ?? DIAGNOSTIC_UNKNOWN,
      reported_at: extensions.reported_at ?? DIAGNOSTIC_UNKNOWN,
      source_document: extensions.source_document ?? DIAGNOSTIC_UNKNOWN,
    },
    mapping_status: status === DIAGNOSTIC_UNKNOWN && rawStatus !== null && rawStatus !== undefined
      ? 'UNSUPPORTED_VALUE'
      : 'MAPPED',
  }
}

function stagingValues(resource) {
  const extensions = extensionMap(resource)
  return {
    status: observationValue(resource) || DIAGNOSTIC_UNKNOWN,
    stage_group: extensions.stage_group ?? DIAGNOSTIC_UNKNOWN,
    t_category: extensions.t_category ?? DIAGNOSTIC_UNKNOWN,
    n_category: extensions.n_category ?? DIAGNOSTIC_UNKNOWN,
    m_category: extensions.m_category ?? DIAGNOSTIC_UNKNOWN,
    basis: extensions.basis ?? DIAGNOSTIC_UNKNOWN,
    assessed_at: extensions.assessed_at ?? DIAGNOSTIC_UNKNOWN,
  }
}

function mergeSingle(existing, incoming, unknownValue = DIAGNOSTIC_UNKNOWN) {
  if (existing === undefined || existing === null || existing === unknownValue) return incoming
  if (incoming === undefined || incoming === null || incoming === unknownValue) return existing
  return existing === incoming ? existing : unknownValue
}

export function diagnosticCaseFromFhirBundle(bundle) {
  const resources = bundleResources(bundle)
  const patientResource = resources.find((resource) => resource.resourceType === 'Patient')
  const conditionResource = resources.find(
    (resource) => resource.resourceType === 'Condition' && localCode(resource.code) === 'breast-cancer',
  )
  const specimenResources = resources.filter((resource) => resource.resourceType === 'Specimen')
  const reportResources = resources.filter((resource) => resource.resourceType === 'DiagnosticReport')
  const values = {
    case_id: bundle.id || '',
    patient: {
      display_name: patientName(patientResource),
      mrn: patientMrn(patientResource),
    },
    evidence: resources.map((resource) => resourceEvidence(resource)),
  }

  if (conditionResource) values.diagnosis = conditionValues(conditionResource)

  const specimen = specimenResources[0]
  if (specimen) values.specimen = specimenValues(specimen)
  if (specimenResources.length > 1) {
    values.evidence.push(resourceEvidence(specimenResources[1], 'MULTIPLE_RESOURCES', {
      note: 'Only the first specimen is active in this narrow demo profile.',
    }))
  }

  const report = reportResources.find((candidate) => {
    const reference = candidate.specimen?.[0]?.reference
    return !reference || !specimen || reference.endsWith(`/${specimen.id}`)
  }) || reportResources[0]
  if (report) {
    const reportData = reportValues(report)
    values.specimen = {
      ...(values.specimen || {}),
      report_id: reportData.report_id,
      report_date: reportData.report_date,
    }
  }

  const biomarkers = {}
  const staging = {}
  for (const resource of resources.filter((candidate) => candidate.resourceType === 'Observation')) {
    const code = localCode(resource.code)
    if (BIOMARKER_CODES[code]) {
      const mapped = biomarkerValues(resource, BIOMARKER_CODES[code])
      biomarkers[mapped.biomarker] = mapped.value
      const evidence = values.evidence.find((item) => item.resource_id === resource.id)
      if (evidence) evidence.mapping_status = mapped.mapping_status
    }
    if (code === 'stage-profile') {
      const next = stagingValues(resource)
      for (const [key, value] of Object.entries(next)) {
        staging[key] = mergeSingle(staging[key], value)
      }
    }
  }
  if (Object.keys(biomarkers).length > 0) values.biomarkers = biomarkers
  if (Object.keys(staging).length > 0) values.staging = staging

  return createDiagnosticCase(values)
}
