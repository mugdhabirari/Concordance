// Narrow FHIR-to-Concordance adapter for the first D5 vertical slice.
// The Bundle is treated as the EHR source of truth. Missing information stays
// unknown; the adapter never guesses clinical values.

import {
  PROGRESSION_STATUS,
  SPECIMEN_STATUS,
  SPECIMEN_TYPE,
  TEST_ADEQUACY,
  TEST_LIFECYCLE,
  TEST_RESULT_STATUS,
} from '../clinicalHistory.js'

export const FHIR_SOURCE_KIND = 'EHR_FHIR'

const PROFILES = {
  primaryCancer: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-primary-cancer-condition',
  metastaticHistory: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-history-of-metastatic-cancer',
  diseaseStatus: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-cancer-disease-status',
  tumorMarker: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-tumor-marker-test',
  humanSpecimen: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-human-specimen',
  cancerMedication: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-cancer-related-medication-request',
}

const CODES = {
  er: '85337-4',
  pr: '85339-0',
  her2: '48676-1',
  progression: '97509-4',
  positive: 'LA6576-8',
  negative: 'LA6577-6',
  progressionValue: '271299001',
}

function resources(bundle) {
  return Array.isArray(bundle?.entry)
    ? bundle.entry.map((entry) => entry?.resource).filter(Boolean)
    : []
}

function hasProfile(resource, profile) {
  return resource?.meta?.profile?.includes(profile) === true
}

function hasCode(concept, code, system = null) {
  return concept?.coding?.some((coding) =>
    coding.code === code && (!system || coding.system === system),
  ) === true
}

function first(resourcesList, predicate) {
  return resourcesList.find(predicate) || null
}

function reference(resource) {
  return resource ? `${resource.resourceType}/${resource.id}` : null
}

function markerValue(observation) {
  const coding = observation?.valueCodeableConcept?.coding || []
  if (coding.some((item) => item.code === CODES.positive)) return 'positive'
  if (coding.some((item) => item.code === CODES.negative)) return 'negative'
  return 'unknown'
}

function markerField(observation) {
  const code = observation?.code?.coding?.find((item) => item.system === 'http://loinc.org')?.code
  if (code === CODES.er) return 'er_status'
  if (code === CODES.pr) return 'pr_status'
  if (code === CODES.her2) return 'her2_status'
  return null
}

function retrievalIsComplete(manifest, category) {
  return manifest?.retrievals?.find((item) => item.category === category)?.status === 'complete'
}

export function adaptD5Bundle(bundle, manifest = null) {
  const all = resources(bundle)
  const patientResource = first(all, (resource) => resource.resourceType === 'Patient')
  const diagnosis = first(all, (resource) => hasProfile(resource, PROFILES.primaryCancer))
  const metastatic = first(all, (resource) => hasProfile(resource, PROFILES.metastaticHistory))
  const progression = first(all, (resource) => hasProfile(resource, PROFILES.diseaseStatus))
  const specimen = first(all, (resource) => hasProfile(resource, PROFILES.humanSpecimen))
  const endocrineMedication = first(all, (resource) => hasProfile(resource, PROFILES.cancerMedication))
  const tumorMarkers = all.filter((resource) => hasProfile(resource, PROFILES.tumorMarker))

  const patient = {
    patient_name: patientResource?.name?.[0]
      ? `${patientResource.name[0].given?.join(' ') || ''} ${patientResource.name[0].family || ''}`.trim()
      : '',
    sex: patientResource?.gender || 'unknown',
    diagnosis_confirmed: hasCode(diagnosis?.verificationStatus, 'confirmed', 'http://terminology.hl7.org/CodeSystem/condition-ver-status'),
    setting: metastatic?.valueBoolean === true ? 'metastatic' : 'unknown',
    er_status: 'unknown',
    pr_status: 'unknown',
    her2_status: 'unknown',
    treatment_naive: endocrineMedication ? false : 'unknown',
    progressing_on_endocrine_therapy: progression && endocrineMedication ? true : 'unknown',
    esr1_tested_this_progression: retrievalIsComplete(manifest, 'molecular-test-orders') ? false : 'unknown',
    progression_events: [],
    current_progression_event_id: null,
    specimens: [],
    molecular_tests: [],
    ehr_source: {
      kind: FHIR_SOURCE_KIND,
      bundle_id: bundle?.id || null,
      patient_reference: reference(patientResource),
      as_of: manifest?.asOf || bundle?.timestamp || null,
      retrieval_manifest_id: manifest?.fixtureId || null,
    },
    ehr_source_fields: [],
    pathology_source_fields: [],
  }

  for (const marker of tumorMarkers) {
    const field = markerField(marker)
    if (field) {
      patient[field] = markerValue(marker)
      patient.pathology_source_fields.push(field)
    }
  }

  const progressionId = reference(progression)
  if (progressionId) {
    patient.current_progression_event_id = progressionId
    patient.progression_events.push({
      progression_event_id: progressionId,
      event_date: progression.effectiveDateTime || null,
      progression_type: hasCode(progression.valueCodeableConcept, CODES.progressionValue, 'http://snomed.info/sct') ? 'DISEASE_PROGRESSION' : 'UNKNOWN',
      endocrine_progression: endocrineMedication ? true : 'unknown',
      status: PROGRESSION_STATUS.CURRENT,
      legacy_derived: false,
    })
  }

  if (specimen) {
    patient.specimens.push({
      specimen_id: reference(specimen),
      collection_date: specimen.collection?.collectedDateTime || null,
      specimen_type: specimen.type?.coding?.some((item) => item.code === 'T-04000') ? SPECIMEN_TYPE.TISSUE : SPECIMEN_TYPE.UNKNOWN,
      anatomical_site: specimen.collection?.bodySite?.text || null,
      tissue_adequacy: 'unknown',
      archival_block_available: 'unknown',
      status: specimen.status === 'available' ? SPECIMEN_STATUS.AVAILABLE : SPECIMEN_STATUS.UNKNOWN,
      legacy_derived: false,
    })
  }

  patient.ehr_source_fields.push(
    'patient_name',
    'sex',
    'diagnosis_confirmed',
    'setting',
    'treatment_naive',
    'progressing_on_endocrine_therapy',
    'esr1_tested_this_progression',
    ...(progressionId ? ['progression_events', 'current_progression_event_id'] : []),
    ...(specimen ? ['specimens'] : []),
  )

  return patient
}

