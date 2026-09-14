// Pure adapter for the local Concordance MVP.
//
// This deliberately understands only the small, explicit synthetic FHIR profile used
// by the demo. It does not call a FHIR server, infer clinical values, or run rules.
// Unknown or unsupported resources remain unknown in the active patient model.

import { createPatient, UNKNOWN } from '../data/patientModel.js'
import {
  PROGRESSION_STATUS,
  SPECIMEN_STATUS,
  SPECIMEN_TYPE,
} from '../data/clinicalHistory.js'

export const CONCORDANCE_DEMO_SYSTEM = 'https://concordance.local/fhir/demo'

const OBSERVATION_FIELDS = {
  'er-status': { key: 'er_status', allowed: ['positive', 'negative'] },
  'pr-status': { key: 'pr_status', allowed: ['positive', 'negative'] },
  'her2-status': { key: 'her2_status', allowed: ['positive', 'negative', 'low', 'ultralow'] },
  'disease-setting': { key: 'setting', allowed: ['early_operable', 'locally_advanced', 'metastatic'] },
  'clinical-stage': { key: 'clinical_stage', allowed: ['I', 'II', 'III', 'IV'] },
  'current-line-of-therapy': { key: 'current_line_of_therapy', type: 'integer' },
  'progressing-on-endocrine-therapy': { key: 'progressing_on_endocrine_therapy', type: 'boolean' },
  'esr1-tested-this-progression': { key: 'esr1_tested_this_progression', type: 'boolean' },
  'prior-endocrine-agent': { key: 'prior_endocrine_agent', allowed: ['AI', 'SERD', 'tamoxifen', 'none'] },
}

const SPECIMEN_TYPES = {
  tissue: SPECIMEN_TYPE.TISSUE,
  plasma: SPECIMEN_TYPE.PLASMA,
  blood: SPECIMEN_TYPE.BLOOD,
  saliva: SPECIMEN_TYPE.SALIVA,
  cytology: SPECIMEN_TYPE.CYTOLOGY,
  other: SPECIMEN_TYPE.OTHER,
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function localCode(value) {
  if (!isRecord(value) || !Array.isArray(value.coding)) return null
  const match = value.coding.find(
    (coding) => coding?.system === CONCORDANCE_DEMO_SYSTEM && typeof coding.code === 'string',
  )
  return match?.code || null
}

function extensionValues(resource, suffix) {
  if (!Array.isArray(resource?.extension)) return []
  const url = `${CONCORDANCE_DEMO_SYSTEM}/${suffix}`
  return resource.extension
    .filter((extension) => extension?.url === url)
    .map((extension) => extensionValue(extension))
    .filter((value) => value !== null && value !== undefined)
}

function extensionValue(extension) {
  if (!isRecord(extension)) return null
  if (Object.prototype.hasOwnProperty.call(extension, 'valueBoolean')) return extension.valueBoolean
  if (Object.prototype.hasOwnProperty.call(extension, 'valueInteger')) return extension.valueInteger
  if (Object.prototype.hasOwnProperty.call(extension, 'valueDecimal')) return extension.valueDecimal
  if (Object.prototype.hasOwnProperty.call(extension, 'valueDateTime')) return extension.valueDateTime
  if (Object.prototype.hasOwnProperty.call(extension, 'valueString')) return extension.valueString
  if (Object.prototype.hasOwnProperty.call(extension, 'valueCode')) return extension.valueCode
  if (Object.prototype.hasOwnProperty.call(extension, 'valueCodeableConcept')) {
    return localCode(extension.valueCodeableConcept)
  }
  return null
}

function observationValue(resource) {
  if (Object.prototype.hasOwnProperty.call(resource, 'valueBoolean')) return resource.valueBoolean
  if (Object.prototype.hasOwnProperty.call(resource, 'valueInteger')) return resource.valueInteger
  if (Object.prototype.hasOwnProperty.call(resource, 'valueDecimal')) return resource.valueDecimal
  if (Object.prototype.hasOwnProperty.call(resource, 'valueDateTime')) return resource.valueDateTime
  if (Object.prototype.hasOwnProperty.call(resource, 'valueCode')) return resource.valueCode
  return localCode(resource.valueCodeableConcept)
}

function addExplicitValue(values, seen, key, value) {
  if (value === null || value === undefined) return
  if (!seen.has(key)) {
    seen.set(key, value)
    values[key] = value
    return
  }
  if (seen.get(key) !== value) {
    seen.set(key, UNKNOWN)
    values[key] = UNKNOWN
  }
}

function mapObservationValue(resource, definition) {
  const value = observationValue(resource)
  if (value === null || value === undefined) return null
  if (definition.type === 'boolean') return typeof value === 'boolean' ? value : UNKNOWN
  if (definition.type === 'integer') return Number.isInteger(value) ? value : UNKNOWN
  if (definition.allowed) return definition.allowed.includes(value) ? value : UNKNOWN
  return value
}

function patientName(resource) {
  const names = Array.isArray(resource?.name) ? resource.name : []
  const name = names.find(isRecord)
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

function mapPatientResource(resource, values, seen) {
  addExplicitValue(values, seen, 'patient_name', patientName(resource))
  addExplicitValue(values, seen, 'mrn', patientMrn(resource))
  addExplicitValue(values, seen, 'date_of_birth', resource.birthDate || '')
  addExplicitValue(
    values,
    seen,
    'sex',
    ['female', 'male'].includes(resource.gender) ? resource.gender : UNKNOWN,
  )
}

function mapConditionResource(resource, values, seen) {
  if (localCode(resource.code) !== 'breast-cancer') return
  const verification = localCode(resource.verificationStatus)
  if (verification === 'confirmed') addExplicitValue(values, seen, 'diagnosis_confirmed', true)
  if (verification === 'refuted') addExplicitValue(values, seen, 'diagnosis_confirmed', false)
}

function mapProgressionResource(resource) {
  const sites = extensionValues(resource, 'site')
  const status = extensionValues(resource, 'status')[0]
  return {
    progression_event_id: resource.id || null,
    event_date: resource.effectiveDateTime || null,
    therapy_line: extensionValues(resource, 'therapy-line')[0] ?? null,
    progression_type: observationValue(resource),
    sites: sites.length ? sites : null,
    endocrine_progression: extensionValues(resource, 'endocrine-progression')[0] ?? null,
    status: status || PROGRESSION_STATUS.UNKNOWN,
  }
}

function mapSpecimenResource(resource) {
  const type = localCode(resource.type)
  const progressionEventId = extensionValues(resource, 'progression-event-id')[0] ?? null
  const diseaseSetting = extensionValues(resource, 'disease-setting')[0] ?? null
  const status = resource.status === 'available' ? SPECIMEN_STATUS.AVAILABLE : SPECIMEN_STATUS.UNKNOWN
  return {
    specimen_id: resource.id || null,
    collection_date: resource.collection?.collectedDateTime || null,
    specimen_type: SPECIMEN_TYPES[type] || SPECIMEN_TYPE.UNKNOWN,
    anatomical_site: extensionValues(resource, 'anatomical-site')[0] ?? null,
    disease_setting: diseaseSetting,
    tissue_adequacy: extensionValues(resource, 'tissue-adequacy')[0] ?? null,
    archival_block_available: extensionValues(resource, 'archival-block-available')[0] ?? null,
    status,
    progression_event_id: progressionEventId,
  }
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

export function patientFromFhirBundle(bundle) {
  const resources = bundleResources(bundle)
  const values = {
    progression_events: [],
    current_progression_event_id: null,
    specimens: [],
    // An explicit empty collection means the fixture has no recorded molecular tests.
    molecular_tests: [],
  }
  const seen = new Map()

  const patientResource = resources.find((resource) => resource.resourceType === 'Patient')
  mapPatientResource(patientResource, values, seen)

  for (const resource of resources) {
    if (resource.resourceType === 'Condition') mapConditionResource(resource, values, seen)
    if (resource.resourceType === 'Observation') {
      const code = localCode(resource.code)
      if (code === 'progression-event') {
        const progression = mapProgressionResource(resource)
        values.progression_events.push(progression)
        if (progression.progression_event_id && progression.status === PROGRESSION_STATUS.CURRENT) {
          values.current_progression_event_id = progression.progression_event_id
        }
      }
      const definition = OBSERVATION_FIELDS[code]
      if (definition) {
        addExplicitValue(values, seen, definition.key, mapObservationValue(resource, definition))
      }
    }
    if (resource.resourceType === 'Specimen') values.specimens.push(mapSpecimenResource(resource))
  }

  return createPatient(values)
}
