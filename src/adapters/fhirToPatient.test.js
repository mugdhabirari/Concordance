import { describe, expect, it } from 'vitest'
import { UNKNOWN } from '../data/patientModel.js'
import {
  PROGRESSION_STATUS,
  SPECIMEN_TYPE,
} from '../data/clinicalHistory.js'
import { evaluateSession } from '../engine/evaluate.js'
import demoBundle from '../data/demoFixtures/d5-esr1-progression.json'
import { patientFromFhirBundle } from './fhirToPatient.js'

const DEMO_SYSTEM = 'https://concordance.local/fhir/demo'

function coding(code) {
  return { coding: [{ system: DEMO_SYSTEM, code }] }
}

function observation(id, code, value) {
  const valueKey = typeof value === 'boolean'
    ? 'valueBoolean'
    : Number.isInteger(value)
      ? 'valueInteger'
      : 'valueCodeableConcept'
  return {
    resourceType: 'Observation',
    id,
    status: 'final',
    code: coding(code),
    [valueKey]: valueKey === 'valueCodeableConcept' ? coding(value) : value,
  }
}

const bundle = {
  resourceType: 'Bundle',
  type: 'collection',
  entry: [
    {
      resource: {
        resourceType: 'Patient',
        id: 'patient-001',
        identifier: [{ type: coding('mrn'), value: 'DEMO-001' }],
        name: [{ text: 'Synthetic Patient' }],
        gender: 'female',
        birthDate: '1970-05-17',
      },
    },
    {
      resource: {
        resourceType: 'Condition',
        id: 'condition-001',
        code: coding('breast-cancer'),
        verificationStatus: coding('confirmed'),
      },
    },
    { resource: observation('er-001', 'er-status', 'positive') },
    { resource: observation('pr-001', 'pr-status', 'positive') },
    { resource: observation('her2-001', 'her2-status', 'negative') },
    { resource: observation('setting-001', 'disease-setting', 'metastatic') },
    { resource: observation('line-001', 'current-line-of-therapy', 3) },
    { resource: observation('progressing-001', 'progressing-on-endocrine-therapy', true) },
    { resource: observation('esr1-001', 'esr1-tested-this-progression', false) },
    { resource: observation('agent-001', 'prior-endocrine-agent', 'AI') },
    {
      resource: {
        resourceType: 'Observation',
        id: 'progression-001',
        status: 'final',
        code: coding('progression-event'),
        effectiveDateTime: '2026-09-01',
        valueCodeableConcept: coding('radiographic'),
        extension: [
          { url: `${DEMO_SYSTEM}/therapy-line`, valueInteger: 3 },
          { url: `${DEMO_SYSTEM}/endocrine-progression`, valueBoolean: true },
          { url: `${DEMO_SYSTEM}/status`, valueCode: 'CURRENT' },
          { url: `${DEMO_SYSTEM}/site`, valueCode: 'liver' },
        ],
      },
    },
    {
      resource: {
        resourceType: 'Specimen',
        id: 'specimen-001',
        status: 'available',
        type: coding('plasma'),
        collection: { collectedDateTime: '2026-09-02' },
        extension: [
          { url: `${DEMO_SYSTEM}/progression-event-id`, valueString: 'progression-001' },
          { url: `${DEMO_SYSTEM}/disease-setting`, valueCode: 'metastatic' },
        ],
      },
    },
  ],
}

describe('patientFromFhirBundle', () => {
  it('maps an explicit synthetic D5/ESR1 profile into the active patient model', () => {
    const patient = patientFromFhirBundle(bundle)

    expect(patient).toMatchObject({
      patient_name: 'Synthetic Patient',
      mrn: 'DEMO-001',
      date_of_birth: '1970-05-17',
      sex: 'female',
      diagnosis_confirmed: true,
      er_status: 'positive',
      pr_status: 'positive',
      her2_status: 'negative',
      setting: 'metastatic',
      current_line_of_therapy: 3,
      progressing_on_endocrine_therapy: true,
      prior_endocrine_agent: 'AI',
      esr1_tested_this_progression: false,
    })
    expect(patient.progression_events).toHaveLength(1)
    expect(patient.specimens).toHaveLength(1)
    expect(patient.molecular_tests).toEqual([])
  })

  it('preserves structured progression and specimen links instead of flattening them', () => {
    const patient = patientFromFhirBundle(bundle)

    expect(patient.current_progression_event_id).toBe('progression-001')
    expect(patient.progression_events[0]).toMatchObject({
      progression_event_id: 'progression-001',
      event_date: '2026-09-01',
      therapy_line: 3,
      progression_type: 'radiographic',
      sites: ['liver'],
      endocrine_progression: true,
      status: PROGRESSION_STATUS.CURRENT,
    })
    expect(patient.specimens[0]).toMatchObject({
      specimen_id: 'specimen-001',
      collection_date: '2026-09-02',
      specimen_type: SPECIMEN_TYPE.PLASMA,
      disease_setting: 'metastatic',
      progression_event_id: 'progression-001',
    })
    expect(patient.clinical_history_sources).toEqual({
      progression_events: 'STRUCTURED',
      specimens: 'STRUCTURED',
      molecular_tests: 'STRUCTURED',
    })
  })

  it('does not infer clinical values from unsupported or missing resources', () => {
    const patient = patientFromFhirBundle({
      resourceType: 'Bundle',
      type: 'collection',
      entry: [{
        resource: {
          resourceType: 'Patient',
          id: 'patient-002',
          gender: 'other',
        },
      }],
    })

    expect(patient.diagnosis_confirmed).toBe(UNKNOWN)
    expect(patient.setting).toBe(UNKNOWN)
    expect(patient.er_status).toBe(UNKNOWN)
    expect(patient.progressing_on_endocrine_therapy).toBe(UNKNOWN)
    expect(patient.esr1_tested_this_progression).toBe(UNKNOWN)
    expect(patient.progression_events).toEqual([])
    expect(patient.specimens).toEqual([])
    expect(patient.molecular_tests).toEqual([])
  })

  it('rejects malformed bundles instead of silently producing a patient', () => {
    expect(() => patientFromFhirBundle(null)).toThrow(/FHIR Bundle/i)
    expect(() => patientFromFhirBundle({ resourceType: 'Patient' })).toThrow(/FHIR Bundle/i)
    expect(() => patientFromFhirBundle({ resourceType: 'Bundle', entry: [] }))
      .toThrow(/Patient resource/i)
  })

  it('feeds the local D5/ESR1 fixture into the existing trigger-only engine path', () => {
    const patient = patientFromFhirBundle(demoBundle)
    const session = evaluateSession(patient, { today: new Date('2026-09-12') })
    const d5 = session.decisions.find((decision) => decision.decision_id === 'D5')

    expect(d5).toMatchObject({
      decision_status: 'POTENTIALLY_PENDING',
      potential_omission_flag: true,
      tier: 'TIER_2',
    })
    expect(d5.tier2.specimen_bucket).toBe('CTDNA')
    expect(session.patient_summary.subtype).toBe('HR_POS_HER2_NEG')
  })
})
