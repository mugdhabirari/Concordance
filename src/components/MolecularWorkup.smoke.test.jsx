import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import fixture from '../data/demoFixtures/d5-esr1-progression.json'
import { patientFromFhirBundle } from '../adapters/fhirToPatient.js'
import { evaluateSession } from '../engine/evaluate.js'
import ResultsView from './ResultsView.jsx'

const patient = patientFromFhirBundle(fixture)
const session = evaluateSession(patient, { today: '2026-09-14T12:00:00Z' })

function resultsMarkup() {
  return renderToStaticMarkup(<ResultsView session={session} patient={patient} onEdit={() => {}} />)
}

describe('patient-specific molecular workup', () => {
  it('classifies every D1-D7 decision into one patient-facing workup group', () => {
    const html = resultsMarkup()

    expect(html).toContain('Patient-specific molecular workup')
    expect(html).toContain('Consider ordering')
    expect(html).toContain('Potential gap — verify')
    expect(html).toContain('Already complete')
    expect(html).toContain('Pending')
    expect(html).toContain('Needs more information')
    expect(html).toContain('Not currently applicable')
    expect(html).toContain('May need reassessment')
    expect(html.match(/data-workup-decision=/g)).toHaveLength(7)
  })

  it('explains actionable findings without overstating trigger-only pathways', () => {
    const html = resultsMarkup()

    expect(html).toContain('Why is this test being suggested?')
    expect(html).toContain('Patient facts')
    expect(html).toContain('Satisfied prerequisites')
    expect(html).toContain('Unsatisfied prerequisites')
    expect(html).toContain('Rule used')
    expect(html).toContain('Scientific rationale')
    expect(html).toContain('Evidence source')
    expect(html).toContain('Tier 2 · Trigger only')
    expect(html).toContain('No assay recommendation is made')
    expect(html).toContain('Physician review and final ordering authority required')
  })

  it('shows an explicitly linked active order as pending', () => {
    const pendingPatient = {
      ...patient,
      molecular_tests: [{
        molecular_test_id: 'esr1-current-order',
        decision_ids: ['D5'],
        test_id: 'esr1',
        lifecycle_status: 'PROCESSING',
        result_status: 'UNKNOWN',
        result_date: null,
      }],
    }
    const pendingSession = evaluateSession(pendingPatient, { today: '2026-09-14T12:00:00Z' })
    const html = renderToStaticMarkup(
      <ResultsView session={pendingSession} patient={pendingPatient} onEdit={() => {}} />,
    )

    expect(html).toContain('data-workup-decision="D5" data-workup-status="PENDING"')
  })

  it('uses a section rather than nesting a second main landmark', () => {
    const html = resultsMarkup()
    expect(html.startsWith('<section')).toBe(true)
    expect(html).not.toContain('<main')
  })
})
