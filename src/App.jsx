import { useState } from 'react'
import { patientFromFhirBundle } from './adapters/fhirToPatient.js'
import { diagnosticCaseFromFhirBundle } from './adapters/fhirToDiagnosticCase.js'
import D5_ESR1_DEMO_FHIR from './data/demoFixtures/d5-esr1-progression.json'
import DIAGNOSTIC_READINESS_DEMO_FHIR from './data/demoFixtures/newly-diagnosed-breast-readiness.json'
import { createPatient } from './data/patientModel.js'
import { createDiagnosticCase } from './diagnostics/diagnosticCase.js'
import { evaluateSession } from './engine/evaluate.js'
import { evaluateDiagnosticReadiness } from './diagnostics/evaluateDiagnosticReadiness.js'
import PatientIntake from './components/PatientIntake.jsx'
import ResultsView from './components/ResultsView.jsx'
import DiagnosticIntake from './components/DiagnosticIntake.jsx'
import DiagnosticResultsView from './components/DiagnosticResultsView.jsx'

function setPath(record, path, value) {
  const keys = path.split('.')
  const result = { ...record }
  let cursor = result
  for (let index = 0; index < keys.length - 1; index += 1) {
    const key = keys[index]
    cursor[key] = { ...(cursor[key] || {}) }
    cursor = cursor[key]
  }
  cursor[keys[keys.length - 1]] = value
  return result
}

// Concordance keeps two explicit local layers:
//   record readiness -> validates whether documented facts are usable
//   molecular workup -> evaluates the D1-D7 decision pathways
// Readiness supports the molecular decision workflow; it is not the end product.
function App() {
  const [workspace, setWorkspace] = useState('molecular')
  const [view, setView] = useState('intake')
  const [diagnosticCase, setDiagnosticCase] = useState(() => createDiagnosticCase())
  const [diagnosticResult, setDiagnosticResult] = useState(null)
  const [patient, setPatient] = useState(() => createPatient())
  const [session, setSession] = useState(null)
  const [demoNotice, setDemoNotice] = useState('')

  function switchWorkspace(nextWorkspace) {
    setWorkspace(nextWorkspace)
    setView('intake')
    setDemoNotice('')
    window.scrollTo(0, 0)
  }

  function handleDiagnosticChange(path, value) {
    setDiagnosticCase((previous) => setPath(previous, path, value))
    setDemoNotice('')
  }

  function handleLoadDiagnosticDemo() {
    setDiagnosticCase(diagnosticCaseFromFhirBundle(DIAGNOSTIC_READINESS_DEMO_FHIR))
    setDiagnosticResult(null)
    setWorkspace('diagnostic')
    setView('intake')
    setDemoNotice('Synthetic case loaded. Review the entered fields, then evaluate readiness.')
    window.scrollTo(0, 0)
  }

  function handleEvaluateDiagnostic() {
    setDiagnosticResult(evaluateDiagnosticReadiness(diagnosticCase, { evaluatedAt: new Date() }))
    setView('results')
    window.scrollTo(0, 0)
  }

  function handleEditDiagnostic() {
    setView('intake')
    window.scrollTo(0, 0)
  }

  function handleLoadMolecularDemo() {
    setPatient(patientFromFhirBundle(D5_ESR1_DEMO_FHIR))
    setSession(null)
    setWorkspace('molecular')
    setView('intake')
    setDemoNotice('Loaded local synthetic FHIR fixture: metastatic progression with ESR1 not tested at this progression.')
    window.scrollTo(0, 0)
  }

  function handleMolecularChange(key, value) {
    setPatient((previous) => ({ ...previous, [key]: value }))
    setDemoNotice('')
  }

  function handleEvaluateMolecular() {
    setSession(evaluateSession(patient, { today: new Date() }))
    setView('results')
    window.scrollTo(0, 0)
  }

  function handleEditMolecular() {
    setView('intake')
    window.scrollTo(0, 0)
  }

  const isDiagnostic = workspace === 'diagnostic'

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <header className="global-banner" role="note">
        <div className="global-banner-inner">
          <span><strong>Educational prototype</strong> — not for patient care.</span>
          <span>Local synthetic data only</span>
        </div>
      </header>

      <header className="product-header">
        <div className="product-header-inner">
          <div className="product-lockup">
            <div className="product-symbol" aria-hidden="true">C</div>
            <div>
              <span className="product-name">Concordance</span>
              <span className="product-mark">MOLECULAR TESTING DECISION SUPPORT</span>
            </div>
          </div>
          <div className="local-mode-badge">
            <span className="local-mode-dot" aria-hidden="true" />
            <span><strong>Local workspace</strong><small>No EHR connection</small></span>
          </div>
        </div>
      </header>

      <main className="app-main" id="main-content">
        <div className="product-head">
          <div className="product-intro">
            <span className="product-eyebrow">EVIDENCE-GROUNDED DECISION SUPPORT</span>
            <h1>Patient-specific molecular workup</h1>
            <p className="product-tagline">
              Identify which testing decisions apply now, what is already covered, and what needs review before the next treatment decision.
            </p>
          </div>
          <nav className="workspace-nav" aria-label="Concordance workspaces">
            <button
              type="button"
              className={`workspace-tab${!isDiagnostic ? ' is-active' : ''}`}
              aria-current={!isDiagnostic ? 'page' : undefined}
              onClick={() => switchWorkspace('molecular')}
            >
              <span>Molecular workup</span>
              <small>Primary decision workspace</small>
            </button>
            <button
              type="button"
              className={`workspace-tab${isDiagnostic ? ' is-active' : ''}`}
              aria-current={isDiagnostic ? 'page' : undefined}
              onClick={() => switchWorkspace('diagnostic')}
            >
              <span>Record readiness</span>
              <small>Validation layer</small>
            </button>
          </nav>
        </div>

        <section className="decision-path" aria-label="Concordance decision workflow">
          <ol>
            <li className={isDiagnostic ? 'is-current' : ''}>
              <span>1 · Validate record</span>
              <small>Usable, missing, conflicting, pending</small>
            </li>
            <li className={!isDiagnostic && view === 'intake' ? 'is-current' : ''}>
              <span>2 · Evaluate D1–D7</span>
              <small>Prerequisites, timing, prior coverage</small>
            </li>
            <li className={!isDiagnostic && view === 'results' ? 'is-current' : ''}>
              <span>3 · Review molecular workup</span>
              <small>Patient-specific decision statuses</small>
            </li>
          </ol>
          <span className="physician-review-badge">Physician review required</span>
        </section>

        {isDiagnostic ? (
          view === 'intake' ? (
            <DiagnosticIntake
              diagnosticCase={diagnosticCase}
              onChange={handleDiagnosticChange}
              onEvaluate={handleEvaluateDiagnostic}
              onLoadDemo={handleLoadDiagnosticDemo}
              onLoadMolecularDemo={handleLoadMolecularDemo}
              demoNotice={demoNotice}
            />
          ) : (
            <DiagnosticResultsView result={diagnosticResult} onEdit={handleEditDiagnostic} />
          )
        ) : (
          view === 'intake' ? (
            <>
              <div className="molecular-workspace-head">
                <span className="diagnostic-kicker">Core workflow · D1–D7 decision pathways</span>
                <h2>Build the patient context</h2>
                <p>Concordance evaluates prerequisites, prior coverage, timing, and unresolved information for each molecular-testing decision. D1 is fully implemented; D2–D7 remain explicitly trigger-only pending sourced clinical review.</p>
              </div>
              <PatientIntake
                patient={patient}
                onChange={handleMolecularChange}
                onEvaluate={handleEvaluateMolecular}
                onLoadDemo={handleLoadMolecularDemo}
                demoNotice={demoNotice}
              />
            </>
          ) : (
            <ResultsView session={session} patient={patient} onEdit={handleEditMolecular} />
          )
        )}
      </main>
    </div>
  )
}

export default App
