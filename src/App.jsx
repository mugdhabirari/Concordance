import { useState } from 'react'
import { createPatient } from './data/patientModel.js'
import { createD1ExamplePatient } from './data/d1ExamplePatient.js'
import { loadPatient, savePatient, clearPatient } from './data/sessionPersist.js'
import { evaluateSession } from './engine/evaluate.js'
import { KB_VERSION } from './data/kb.js'
import PatientIntake from './components/PatientIntake.jsx'
import ResultsView from './components/ResultsView.jsx'

// Concordance — molecular test completeness checker.
// Intake (Layer 0) -> Evaluate -> Results. Nothing is recommended until the
// user presses Evaluate; the results view is a distinct screen, not a live panel.
function App() {
  const [patient, setPatient] = useState(() => createPatient(loadPatient() || {}))
  const [view, setView] = useState('intake') // 'intake' | 'results'
  const [session, setSession] = useState(null)

  function handleChange(key, value) {
    setPatient((prev) => {
      const next = { ...prev, [key]: value }
      savePatient(next)
      return next
    })
  }

  function handleLoadD1Example() {
    const next = createD1ExamplePatient()
    setPatient(next)
    savePatient(next)
  }

  function handleNewPatient() {
    const next = createPatient()
    setPatient(next)
    clearPatient()
    setSession(null)
    setView('intake')
  }

  function handleEvaluate() {
    savePatient(patient)
    setSession(evaluateSession(patient, { today: new Date() }))
    setView('results')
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
          <PatientIntake
            patient={patient}
            onChange={handleChange}
            onEvaluate={handleEvaluate}
            onLoadD1Example={handleLoadD1Example}
            onNewPatient={handleNewPatient}
          />
        </main>
      ) : (
        <ResultsView session={session} onEdit={handleEdit} />
      )}
    </div>
  )
}

export default App
