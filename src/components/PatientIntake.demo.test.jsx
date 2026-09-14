import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import App from '../App.jsx'
import fixture from '../data/demoFixtures/d5-esr1-progression.json'
import { patientFromFhirBundle } from '../adapters/fhirToPatient.js'
import PatientIntake from './PatientIntake.jsx'

// The local demo must be discoverable without adding a network dependency or
// bypassing the existing Evaluate step.
describe('local MVP demo entry point', () => {
  it('exposes the synthetic FHIR D5/ESR1 loader on the intake screen', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html).toContain('Load synthetic D5 / ESR1 demo')
    expect(html).toContain('Synthetic FHIR fixture')
    expect(html).toContain('Nothing is evaluated until you press Evaluate')
  })

  it('organizes patient information around the molecular decision workflow', () => {
    const patient = patientFromFhirBundle(fixture)
    const html = renderToStaticMarkup(
      <PatientIntake
        patient={patient}
        onChange={() => {}}
        onEvaluate={() => {}}
        onLoadDemo={() => {}}
        demoNotice=""
      />,
    )

    expect(html).toContain('aria-label="Current molecular case context"')
    expect(html).toContain('Patient and disease')
    expect(html).toContain('Treatment and progression')
    expect(html).toContain('Testing and specimens')
    expect(html).toContain('Metastatic')
    expect(html).toContain('HR+ / HER2−')
    expect(html).toContain('Endocrine progression')
    expect(html).toContain('ESR1 not tested this progression')
    expect(html).toContain('Evaluate molecular workup')
  })
})
