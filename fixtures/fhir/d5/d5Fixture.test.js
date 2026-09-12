import { describe, expect, it } from 'vitest'
import bundle from './d5-esr1-context.bundle.json'
import manifest from './d5-esr1-context.retrieval-manifest.json'

const profiles = {
  cancerPatient: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-cancer-patient',
  primaryCancer: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-primary-cancer-condition',
  metastaticHistory: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-history-of-metastatic-cancer',
  diseaseStatus: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-cancer-disease-status',
  tumorMarker: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-tumor-marker-test',
  humanSpecimen: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-human-specimen',
  cancerMedication: 'http://hl7.org/fhir/us/mcode/StructureDefinition/mcode-cancer-related-medication-request',
}

const expectedResourceKeys = [
  'Condition/condition-primary-breast-cancer',
  'MedicationRequest/medication-request-endocrine-therapy',
  'Observation/observation-current-progression',
  'Observation/observation-er-positive',
  'Observation/observation-her2-negative',
  'Observation/observation-metastatic-history',
  'Observation/observation-pr-positive',
  'Patient/patient-d5-synthetic-001',
  'Specimen/specimen-historical-breast-tissue',
]

function resources(resourceType) {
  return bundle.entry
    .map((entry) => entry.resource)
    .filter((resource) => !resourceType || resource.resourceType === resourceType)
}

function resourceKey(resource) {
  return `${resource.resourceType}/${resource.id}`
}

function hasProfile(resource, profile) {
  return resource.meta?.profile?.includes(profile) === true
}

function codingHas(codeableConcept, system, code) {
  return codeableConcept?.coding?.some(
    (coding) => coding.system === system && coding.code === code,
  ) === true
}

function collectReferences(value, references = []) {
  if (Array.isArray(value)) {
    for (const item of value) collectReferences(item, references)
    return references
  }
  if (!value || typeof value !== 'object') return references
  for (const [key, item] of Object.entries(value)) {
    if (key === 'reference' && typeof item === 'string') references.push(item)
    else collectReferences(item, references)
  }
  return references
}

describe('synthetic D5 FHIR fixture', () => {
  it('is a small FHIR R4 collection with one explicitly synthetic Patient', () => {
    expect(bundle.resourceType).toBe('Bundle')
    expect(bundle.type).toBe('collection')
    expect(bundle.meta.tag).toContainEqual(expect.objectContaining({ code: 'synthetic' }))

    const patients = resources('Patient')
    expect(patients).toHaveLength(1)
    expect(patients[0].id).toBe('patient-d5-synthetic-001')
    expect(hasProfile(patients[0], profiles.cancerPatient)).toBe(true)
    expect(patients[0].meta.tag).toContainEqual(expect.objectContaining({ code: 'synthetic' }))
    expect(patients[0].name[0]).toEqual(expect.objectContaining({
      family: 'Synthetic',
      given: ['D5'],
    }))
  })

  it('uses stable unique resource IDs and resolvable internal references', () => {
    const allResources = resources()
    const keys = allResources.map(resourceKey)
    expect([...keys].sort()).toEqual(expectedResourceKeys)
    expect(new Set(keys).size).toBe(keys.length)

    const fullUrls = bundle.entry.map((entry) => entry.fullUrl)
    expect(new Set(fullUrls).size).toBe(fullUrls.length)
    expect(fullUrls.every((url) => url.startsWith('https://example.org/fhir/'))).toBe(true)

    const knownResources = new Set(keys)
    const references = collectReferences(bundle)
    expect(references.length).toBeGreaterThan(0)
    for (const reference of references) expect(knownResources.has(reference)).toBe(true)
  })

  it('contains active breast-cancer and metastatic context', () => {
    const diagnosis = resources('Condition').find((resource) => hasProfile(resource, profiles.primaryCancer))
    expect(diagnosis).toBeDefined()
    expect(codingHas(diagnosis.code, 'http://snomed.info/sct', '254837009')).toBe(true)
    expect(codingHas(diagnosis.clinicalStatus, 'http://terminology.hl7.org/CodeSystem/condition-clinical', 'active')).toBe(true)
    expect(codingHas(diagnosis.verificationStatus, 'http://terminology.hl7.org/CodeSystem/condition-ver-status', 'confirmed')).toBe(true)

    const metastatic = resources('Observation').find((resource) => hasProfile(resource, profiles.metastaticHistory))
    expect(metastatic).toBeDefined()
    expect(metastatic.valueBoolean).toBe(true)
    expect(metastatic.focus).toContainEqual({ reference: resourceKey(diagnosis) })
  })

  it('represents ER, PR, and HER2 results on a historical breast specimen', () => {
    const specimen = resources('Specimen').find((resource) => hasProfile(resource, profiles.humanSpecimen))
    expect(specimen).toBeDefined()
    expect(specimen.collection.collectedDateTime).toBe('2023-02-10')

    const tumorMarkers = resources('Observation').filter((resource) => hasProfile(resource, profiles.tumorMarker))
    expect(tumorMarkers).toHaveLength(3)

    const expectedMarkers = new Map([
      ['85337-4', 'LA6576-8'],
      ['85339-0', 'LA6576-8'],
      ['48676-1', 'LA6577-6'],
    ])
    for (const [markerCode, resultCode] of expectedMarkers) {
      const marker = tumorMarkers.find((resource) => codingHas(resource.code, 'http://loinc.org', markerCode))
      expect(marker).toBeDefined()
      expect(codingHas(marker.valueCodeableConcept, 'http://loinc.org', resultCode)).toBe(true)
      expect(marker.specimen.reference).toBe(resourceKey(specimen))
    }
  })

  it('contains a dated current progression observation and endocrine-treatment context', () => {
    const progression = resources('Observation').find((resource) => hasProfile(resource, profiles.diseaseStatus))
    expect(progression).toBeDefined()
    expect(progression.effectiveDateTime).toBe('2026-07-15')
    expect(Number.isNaN(Date.parse(progression.effectiveDateTime))).toBe(false)
    expect(codingHas(progression.code, 'http://loinc.org', '97509-4')).toBe(true)
    expect(codingHas(progression.valueCodeableConcept, 'http://snomed.info/sct', '271299001')).toBe(true)

    const endocrineTreatment = resources('MedicationRequest').find(
      (resource) => hasProfile(resource, profiles.cancerMedication),
    )
    expect(endocrineTreatment).toBeDefined()
    expect(endocrineTreatment.status).toBe('active')
    expect(codingHas(
      endocrineTreatment.medicationCodeableConcept,
      'http://www.nlm.nih.gov/research/umls/rxnorm',
      '72965',
    )).toBe(true)
  })

  it('has a valid retrieval manifest that distinguishes complete absence from missing data', () => {
    expect(manifest).toEqual(expect.objectContaining({
      manifestVersion: '1.0.0',
      fixtureId: 'd5-esr1-context',
      synthetic: true,
      fhirVersion: '4.0.1',
      mcodeVersion: '4.0.0',
      bundleFile: 'd5-esr1-context.bundle.json',
      patientReference: 'Patient/patient-d5-synthetic-001',
    }))
    expect(Number.isNaN(Date.parse(manifest.retrievedAt))).toBe(false)
    expect(Number.isNaN(Date.parse(manifest.asOf))).toBe(false)

    const categories = manifest.retrievals.map((retrieval) => retrieval.category)
    expect(new Set(categories).size).toBe(categories.length)
    for (const retrieval of manifest.retrievals) {
      expect(['complete', 'not-retrieved']).toContain(retrieval.status)
      expect(retrieval.resourceTypes.length).toBeGreaterThan(0)
      expect(typeof retrieval.queryScope).toBe('string')
      for (const reference of retrieval.matchedResourceReferences) {
        expect(expectedResourceKeys).toContain(reference)
      }
    }

    const molecularOrders = manifest.retrievals.find(
      (retrieval) => retrieval.category === 'molecular-test-orders',
    )
    expect(molecularOrders).toEqual(expect.objectContaining({
      status: 'complete',
      matchedResourceReferences: [],
      absenceMeaning: 'searched-completely-and-not-found',
    }))

    const clinicalNotes = manifest.retrievals.find(
      (retrieval) => retrieval.category === 'unstructured-clinical-notes',
    )
    expect(clinicalNotes).toEqual(expect.objectContaining({
      status: 'not-retrieved',
      matchedResourceReferences: [],
      absenceMeaning: 'unknown-not-retrieved',
    }))
  })

  it('contains no real patient identifiers or common direct identifiers', () => {
    const patient = resources('Patient')[0]
    expect(patient).not.toHaveProperty('identifier')
    expect(patient).not.toHaveProperty('telecom')
    expect(patient).not.toHaveProperty('address')
    expect(patient).not.toHaveProperty('contact')
    expect(patient).not.toHaveProperty('photo')

    const serialized = JSON.stringify({ bundle, manifest })
    expect(serialized).not.toMatch(/\bMRN\b/i)
    expect(serialized).not.toMatch(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
    expect(serialized).not.toMatch(/\b\d{3}[-.)\s]+\d{3}[-.\s]+\d{4}\b/)
  })
})
