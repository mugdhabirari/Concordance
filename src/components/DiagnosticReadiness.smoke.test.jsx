import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import fixture from '../data/demoFixtures/newly-diagnosed-breast-readiness.json'
import { diagnosticCaseFromFhirBundle } from '../adapters/fhirToDiagnosticCase.js'
import { createDiagnosticCase } from '../diagnostics/diagnosticCase.js'
import { evaluateDiagnosticReadiness } from '../diagnostics/evaluateDiagnosticReadiness.js'
import DiagnosticIntake from './DiagnosticIntake.jsx'
import DiagnosticResultsView from './DiagnosticResultsView.jsx'
import App from '../App.jsx'

const completeCase = diagnosticCaseFromFhirBundle(fixture)
const completeResult = evaluateDiagnosticReadiness(completeCase, { evaluatedAt: '2026-09-13T12:00:00Z' })

function intakeMarkup(caseData = completeCase) {
  return renderToStaticMarkup(
    <DiagnosticIntake
      diagnosticCase={caseData}
      onChange={() => {}}
      onEvaluate={() => {}}
      onLoadDemo={() => {}}
      onLoadMolecularDemo={() => {}}
      demoNotice=""
    />,
  )
}

describe('Concordance product workspace', () => {
  it('opens on molecular workup and keeps record readiness as a validation layer', () => {
    const html = renderToStaticMarkup(<App />)
    expect(html).toContain('Patient-specific molecular workup')
    expect(html).toContain('Molecular workup')
    expect(html).toContain('Primary decision workspace')
    expect(html).toContain('Record readiness')
    expect(html).toContain('Validation layer')
    expect(html).toContain('D1–D7 decision pathways')
    expect(html).not.toContain('Legacy workspace')
  })

  it('shows the three-layer path from record quality to physician-reviewed workup', () => {
    const html = renderToStaticMarkup(<App />)
    expect(html).toContain('1 · Validate record')
    expect(html).toContain('2 · Evaluate D1–D7')
    expect(html).toContain('3 · Review molecular workup')
    expect(html).toContain('Physician review required')
  })

  it('provides an accessible product shell and clear local-mode status', () => {
    const html = renderToStaticMarkup(<App />)
    expect(html).toContain('href="#main-content"')
    expect(html).toContain('Skip to main content')
    expect(html).toContain('Local workspace')
    expect(html).toContain('aria-current="page"')
    expect(html).toContain('id="main-content"')
  })
})

describe('diagnostic readiness intake', () => {
  it('labels the workflow and keeps the local synthetic demo discoverable', () => {
    const html = intakeMarkup()
    expect(html).toContain('Diagnostic readiness')
    expect(html).toContain('Load synthetic diagnostic case')
    expect(html).toContain('Synthetic FHIR fixture')
    expect(html).toContain('Nothing is evaluated until you press Evaluate')
    expect(html).toContain('Load synthetic D5 / ESR1 demo')
  })

  it('keeps patient context visible before evaluation', () => {
    const completeHtml = intakeMarkup()
    const emptyHtml = intakeMarkup(createDiagnosticCase())

    expect(completeHtml).toContain('aria-label="Current case context"')
    expect(completeHtml).toContain('Current case')
    expect(completeHtml).toContain('Awaiting evaluation')
    expect(completeHtml).toContain('Stage group')
    expect(emptyHtml).toContain('Unnamed synthetic case')
    expect(emptyHtml).toContain('No local identifier')
  })

  it('guides users through the five review sections and reports entry progress', () => {
    const completeHtml = intakeMarkup()
    const emptyHtml = intakeMarkup(createDiagnosticCase())

    expect(completeHtml).toContain('Review workflow')
    expect(completeHtml).toContain('aria-label="Diagnostic readiness workflow"')
    expect(completeHtml).toContain('href="#diagnosis-pathology"')
    expect(completeHtml).toContain('href="#specimen-trace"')
    expect(completeHtml).toContain('href="#biomarker-profile"')
    expect(completeHtml).toContain('href="#stage-documentation"')
    expect(completeHtml).toContain('progress')
    expect(completeHtml).toContain('Core record entered')
    expect(emptyHtml).toContain('Core record needs data')
  })

  it('keeps the primary evaluation action available in the workflow rail', () => {
    const html = intakeMarkup()
    expect(html).toContain('workflow-evaluate-button')
    expect(html.match(/Evaluate readiness/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('does not offer the ER-only low-positive category for HER2', () => {
    const html = intakeMarkup()
    const her2Card = html.slice(html.indexOf('<h3>HER2</h3>'))
    expect(her2Card).not.toContain('value="LOW_POSITIVE"')
  })

  it('shows explicit unknown controls for diagnostic facts', () => {
    const html = intakeMarkup(createDiagnosticCase())
    expect(html).toContain('Unknown')
    expect(html).toContain('Primary site')
    expect(html).toContain('HER2 IHC score')
    expect(html).toContain('Stage group')
  })
})

describe('diagnostic readiness results', () => {
  it('renders the readiness headline, five checks, trace, and source status', () => {
    const html = renderToStaticMarkup(<DiagnosticResultsView result={completeResult} onEdit={() => {}} />)
    expect(html).toContain('Documentation complete for qualified clinical review')
    expect(html).toContain('5 / 5')
    expect(html).toContain('DX-003')
    expect(html).toContain('ER / PR / HER2 profile')
    expect(html).toContain('Decision trace')
    expect(html).toContain('NOT CLINICALLY REVIEWED')
    expect(html).toContain('DX-SRC-ASCO-CAP-HER2')
    expect(html).toContain('does not calculate stage')
    expect(html).toContain('Review summary')
    expect(html).toContain('No blocking findings')
    expect(html).toContain('Review queue')
    expect(html).toContain('0 checks need attention')
    expect(html).toContain('5 checks reviewed')
    expect(html).toContain('href="#check-DX-001"')
    expect(html).toContain('id="check-DX-001"')
    expect(html).toContain('View inputs and provenance')
    expect(html).toContain('<details')
  })

  it('renders missing data and conflicts as separate review queues', () => {
    const incomplete = evaluateDiagnosticReadiness(createDiagnosticCase({
      diagnosis: { primary_site: 'BREAST', status: 'CONFIRMED', disease_type: 'INVASIVE_CARCINOMA' },
      biomarkers: { her2: { status: 'INDETERMINATE', method: 'IHC', ihc_score: '2+', ish_result: 'NOT_PERFORMED' } },
      staging: { status: 'PENDING' },
    }))
    const conflicting = evaluateDiagnosticReadiness(createDiagnosticCase({
      diagnosis: { primary_site: 'BREAST', status: 'CONFIRMED', disease_type: 'DCIS', invasive: true },
    }))
    const incompleteHtml = renderToStaticMarkup(<DiagnosticResultsView result={incomplete} onEdit={() => {}} />)
    const conflictHtml = renderToStaticMarkup(<DiagnosticResultsView result={conflicting} onEdit={() => {}} />)

    expect(incompleteHtml).toContain('Diagnostic workup documentation is incomplete')
    expect(incompleteHtml).toContain('Review queue')
    expect(incompleteHtml).toContain('checks need attention')
    expect(incompleteHtml).toContain('Review details')
    expect(incompleteHtml).toContain('Missing information')
    expect(incompleteHtml).toContain('biomarkers.her2.ish_result')
    expect(incompleteHtml).toContain('Stage group is not calculated')
    expect(conflictHtml).toContain('Conflicting diagnostic facts require reconciliation')
    expect(conflictHtml).toContain('Conflicting facts')
    expect(conflictHtml).toContain('diagnosis.disease_type')
  })
})
