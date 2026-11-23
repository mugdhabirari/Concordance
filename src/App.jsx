import { useState } from 'react'
import { createPatient } from './data/patientModel.js'
import { createD1ExamplePatient } from './data/d1ExamplePatient.js'
import { loadPatient, savePatient } from './data/sessionPersist.js'
import {
  listCases,
  upsertCase,
  removeCase,
  makeCase,
  getActiveCaseId,
  setActiveCaseId,
} from './data/caseLibrary.js'
import { evaluateSession } from './engine/evaluate.js'
import { KB_VERSION } from './data/kb.js'
import PatientIntake from './components/PatientIntake.jsx'
import ResultsView from './components/ResultsView.jsx'
import CaseRail from './components/CaseRail.jsx'
import Landing from './components/Landing.jsx'

function boot() {
  const stored = loadPatient()
  const cases = listCases()
  const activeId = getActiveCaseId()
  const active = cases.find((row) => row.id === activeId)

  if (stored && !active) {
    const rec = makeCase(stored)
    upsertCase(rec)
    setActiveCaseId(rec.id)
    return { patient: createPatient(stored), cases: listCases(), activeId: rec.id }
  }
  if (active) {
    return { patient: createPatient(active.patient), cases, activeId: active.id }
  }
  return { patient: createPatient(stored || {}), cases, activeId: activeId || null }
}

function persistOpen(id, patient) {
  savePatient(patient)
  if (!id) {
    const rec = makeCase(patient)
    upsertCase(rec)
    setActiveCaseId(rec.id)
    return rec.id
  }
  upsertCase({ id, patient })
  setActiveCaseId(id)
  return id
}

function App() {
  const initial = boot()
  const [patient, setPatient] = useState(initial.patient)
  const [cases, setCases] = useState(initial.cases)
  const [activeId, setActiveId] = useState(initial.activeId)
  const [view, setView] = useState('landing')
  const [session, setSession] = useState(null)

  function commit(nextPatient, id = activeId) {
    const nextId = persistOpen(id, nextPatient)
    setActiveId(nextId)
    setCases(listCases())
    return nextId
  }

  function handleChange(key, value) {
    setPatient((prev) => {
      const next = { ...prev, [key]: value }
      commit(next)
      return next
    })
  }

  function handleLoadD1Example() {
    const next = createD1ExamplePatient()
    setPatient(next)
    commit(next)
    setSession(null)
    setView('intake')
  }

  function handleNewPatient() {
    const rec = makeCase(createPatient())
    upsertCase(rec)
    setActiveCaseId(rec.id)
    setActiveId(rec.id)
    setCases(listCases())
    setPatient(createPatient())
    savePatient(createPatient())
    setSession(null)
    setView('intake')
  }

  function handleSelect(id) {
    const row = listCases().find((c) => c.id === id)
    if (!row) return
    const next = createPatient(row.patient)
    setActiveCaseId(id)
    setActiveId(id)
    setPatient(next)
    savePatient(next)
    setSession(null)
    setView('intake')
  }

  function handleDelete(id) {
    const left = removeCase(id)
    setCases(left)
    if (id !== activeId) return
    if (left[0]) handleSelect(left[0].id)
    else handleNewPatient()
  }

  function handleEvaluate() {
    commit(patient)
    setSession(evaluateSession(patient, { today: new Date() }))
    setView('results')
    window.scrollTo(0, 0)
  }

  function handleEdit() {
    setView('intake')
    window.scrollTo(0, 0)
  }

  function handleOpenApp() {
    setView('intake')
    window.scrollTo(0, 0)
  }

  function handleLandingExample() {
    const next = createD1ExamplePatient()
    setPatient(next)
    commit(next)
    setSession(evaluateSession(next, { today: new Date() }))
    setView('results')
    window.scrollTo(0, 0)
  }

  if (view === 'landing') {
    return <Landing onOpenApp={handleOpenApp} onSeeExample={handleLandingExample} />
  }

  return (
    <div className="app-shell">
      <CaseRail
        cases={cases}
        activeId={activeId}
        onSelect={handleSelect}
        onNew={handleNewPatient}
        onDelete={handleDelete}
      />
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
          <ResultsView session={session} onEdit={handleEdit} onPrint={() => window.print()} />
        )}
      </div>
    </div>
  )
}

export default App

