import { describe, expect, it } from 'vitest'
import bundle from '../../../fixtures/fhir/d5/d5-esr1-context.bundle.json'
import manifest from '../../../fixtures/fhir/d5/d5-esr1-context.retrieval-manifest.json'
import { adaptD5Bundle } from './d5Adapter.js'
import { createPatient } from '../patientModel.js'
import { evaluateSession } from '../../engine/evaluate.js'

describe('D5 FHIR adapter', () => {
  it('maps the synthetic EHR record into the existing patient model', () => {
    const patient = adaptD5Bundle(bundle, manifest)

    expect(patient.ehr_source.kind).toBe('EHR_FHIR')
    expect(patient.sex).toBe('female')
    expect(patient.diagnosis_confirmed).toBe(true)
    expect(patient.setting).toBe('metastatic')
    expect(patient.er_status).toBe('positive')
    expect(patient.pr_status).toBe('positive')
    expect(patient.her2_status).toBe('negative')
    expect(patient.progressing_on_endocrine_therapy).toBe(true)
    expect(patient.esr1_tested_this_progression).toBe(false)
    expect(patient.progression_events).toHaveLength(1)
    expect(patient.specimens).toHaveLength(1)
    expect(patient.pathology_source_fields).toEqual(expect.arrayContaining([
      'er_status', 'pr_status', 'her2_status',
    ]))
  })

  it('does not invent a negative ESR1 result when order retrieval was incomplete', () => {
    const incomplete = {
      ...manifest,
      retrievals: manifest.retrievals.map((item) => item.category === 'molecular-test-orders'
        ? { ...item, status: 'not-retrieved' }
        : item),
    }
    expect(adaptD5Bundle(bundle, incomplete).esr1_tested_this_progression).toBe('unknown')
  })

  it('passes the imported patient into the existing D5 engine', () => {
    const session = evaluateSession(createPatient(adaptD5Bundle(bundle, manifest)), {
      today: new Date('2026-07-20T12:00:00Z'),
    })
    const d5 = session.decisions.find((decision) => decision.decision_id === 'D5')

    expect(d5.decision_status).toBe('POTENTIALLY_PENDING')
    expect(d5.potential_omission_flag).toBe(true)
  })
})
