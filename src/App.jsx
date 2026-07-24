import { KB_VERSION } from './data/kb.js'

// Concordance — molecular test completeness checker.
// T1 shell only: header + disclaimer. Intake (T7) and results (T8) mount here.
function App() {
  return (
    <div className="app">
      <header className="global-banner">
        Concordance — educational concept, not for patient care. Deterministic
        completeness check against a dated guideline snapshot.
      </header>
      <main className="app-main">
        <h1 className="product-title">Concordance</h1>
        <p className="product-tagline">
          Molecular test completeness at the point of order.
        </p>
        <p className="kb-stamp">
          Spec {KB_VERSION.spec} · recurrence-assay KB {KB_VERSION.recurrence_assays}
        </p>
        <p className="build-note">Intake and results views are under construction.</p>
      </main>
    </div>
  )
}

export default App
