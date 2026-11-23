// Landing view: the front door of the app. Explains the problem, the five
// rules the engine follows, and the evidence base — then hands off to the
// intake form or a worked example. No clinical logic lives here.
export default function Landing({ onOpenApp, onSeeExample }) {
  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <span className="landing-wordmark">Concordance</span>
          <button type="button" className="btn-primary btn-nav" onClick={onOpenApp}>
            Open the app
          </button>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <p className="landing-eyebrow">Clinical decision support — concept</p>
          <h1 className="landing-h1">Never miss a molecular test.</h1>
          <p className="landing-sub">
            Molecular test completeness at the point of order. For this patient, at this
            moment — is there a pending decision with an unordered test behind it?
          </p>
          <div className="landing-cta-row">
            <button type="button" className="btn-primary btn-lg" onClick={onOpenApp}>
              Open the app
            </button>
            <button type="button" className="btn-secondary btn-lg" onClick={onSeeExample}>
              See an example case
            </button>
          </div>
        </section>

        <section className="landing-section">
          <h2 className="landing-h2">The problem</h2>
          <div className="landing-problem-grid">
            <div className="landing-problem-item">
              <h3>Seven decisions, one patient</h3>
              <p>
                A single breast cancer case can carry up to seven molecular test decisions —
                recurrence assays, germline testing, somatic profiling, and more. Each one
                is a chance to miss something.
              </p>
            </div>
            <div className="landing-problem-item">
              <h3>Guidelines that disagree</h3>
              <p>
                ASCO, NCCN, NICE, and ESMO do not always agree about the same patient. A
                clinician checking one guideline can miss what another recommends.
              </p>
            </div>
            <div className="landing-problem-item">
              <h3>Company claims vs. neutral evidence</h3>
              <p>
                Assay makers publish their own evidence for their own tests. Concordance
                keeps company-sponsored claims separate from independent guideline
                positions, so the source of a claim is always visible.
              </p>
            </div>
          </div>
        </section>

        <section className="landing-section">
          <h2 className="landing-h2">How it thinks</h2>
          <p className="landing-section-sub">
            Five rules govern every evaluation. They are the product.
          </p>
          <div className="landing-cards">
            <article className="landing-card">
              <span className="landing-card-num">01</span>
              <h3>Usefulness before eligibility</h3>
              <p>
                A test only matters if its result would change what happens next.
                Concordance checks that first, before it checks whether the patient is
                eligible.
              </p>
            </article>
            <article className="landing-card">
              <span className="landing-card-num">02</span>
              <h3>Never guessing</h3>
              <p>
                When a fact is missing, it stays unknown — and the app shows exactly which
                decisions depend on it. Nothing is filled in by assumption.
              </p>
            </article>
            <article className="landing-card">
              <span className="landing-card-num">03</span>
              <h3>Disagreement shown, never resolved</h3>
              <p>
                When sources disagree, both positions appear side by side with their
                sources. The app never picks a winner for you.
              </p>
            </article>
            <article className="landing-card">
              <span className="landing-card-num">04</span>
              <h3>Source-level provenance</h3>
              <p>
                Every recommendation traces to a specific guideline, trial, or regulator.
                Any claim can be checked at its source.
              </p>
            </article>
            <article className="landing-card">
              <span className="landing-card-num">05</span>
              <h3>Additive only</h3>
              <p>
                Concordance only flags tests that may have been missed. It never argues
                against a test a clinician has ordered.
              </p>
            </article>
          </div>
        </section>

        <section className="landing-section landing-evidence">
          <h2 className="landing-h2">Built on verified evidence</h2>
          <p className="landing-section-sub">
            13 sources verified November 2026. Every claim in the app traces to a named
            source.
          </p>
          <ul className="landing-source-chips">
            <li>NCCN Breast Cancer v4.2025</li>
            <li>ESMO 2024</li>
            <li>FDA 510(k) K201902</li>
            <li>TAILORx</li>
            <li>RxPONDER</li>
            <li>MINDACT</li>
            <li>OPTIMA</li>
          </ul>
        </section>
      </main>

      <footer className="landing-footer">
        <p>
          Concordance is an educational concept, not a clinical tool, and not for patient
          care. It is deterministic — no large language model is in the decision path.
        </p>
      </footer>
    </div>
  )
}
