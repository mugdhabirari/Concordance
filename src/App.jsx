import { useState } from 'react'
import { createPatient } from './data/patientModel.js'
import { evaluateSession } from './engine/evaluate.js'
import { KB_VERSION } from './data/kb.js'
import PatientIntake from './components/PatientIntake.jsx'
import ResultsView from './components/ResultsView.jsx'
import d5Bundle from '../fixtures/fhir/d5/d5-esr1-context.bundle.json'
import d5Manifest from '../fixtures/fhir/d5/d5-esr1-context.retrieval-manifest.json'
import { adaptD5Bundle } from './data/fhir/d5Adapter.js'

// Concordance — molecular test completeness checker.
// Intake (Layer 0) -> Evaluate -> Results. Nothing is recommended until the
// user presses Evaluate; the results view is a distinct screen, not a live panel.
function App() {
  const [patient, setPatient] = useState(() => createPatient())
  const [view, setView] = useState('intake') // 'intake' | 'results'
  const [session, setSession] = useState(null)
  const [source, setSource] = useState(null)

  function handleChange(key, value) {
    setPatient((prev) => ({ ...prev, [key]: value }))
  }

  function handleEvaluate() {
    setSession(evaluateSession(patient, { today: new Date() }))
    setView('results')
    window.scrollTo(0, 0)
  }

  function handleLoadEhr() {
    setPatient(createPatient(adaptD5Bundle(d5Bundle, d5Manifest)))
    setSource({ label: 'Synthetic EHR record', kind: 'EHR source of truth' })
    setSession(null)
    setView('intake')
    window.scrollTo(0, 0)
  }

  function handleEdit() {
    setView('intake')
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <header className="global-banner">
        <strong>Concordance</strong> — educational concept, not for patient care. Deterministic
        completeness check against a dated guideline snapshot ({KB_VERSION.recurrence_assays}).
        Verify against current guidance; defer to a qualified clinician.
      </header>

      {view === 'intake' ? (
        <main className="app-main">
          <div className="product-head">
            <h1 className="product-title">Concordance</h1>
            <p className="product-tagline">
              Molecular test completeness at the point of order. For this patient, at this moment —
              is there a pending decision with an unordered test behind it?
            </p>
          </div>
          <section className="source-panel" aria-label="Patient information source">
            <div>
              <h2 className="source-title">Start with the patient record</h2>
              <p className="source-copy">
                Information from the EHR is used as the source of truth. Complete any missing
                pathology details below, then run the molecular-readiness check.
              </p>
              {source && <p className="source-status"><strong>{source.label}</strong> loaded · {source.kind}</p>}
            </div>
            <button type="button" className="btn-source" onClick={handleLoadEhr}>
              Load synthetic EHR patient
            </button>
          </section>
          <PatientIntake patient={patient} onChange={handleChange} onEvaluate={handleEvaluate} />
        </main>
      ) : (
        <ResultsView session={session} onEdit={handleEdit} />
      )}
    </div>
  )
}

export default App
