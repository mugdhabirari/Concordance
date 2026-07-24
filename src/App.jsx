import { useMemo, useState } from 'react'
import kb from './data/breastCancerKb.js'
import layer0Schema from './data/layer0Schema.js'
import { getDefaultProfile, isProfileSubmittable } from './data/patientProfile.js'
import { getRecommendations } from './data/recommendationEngine.js'
import PatientProfilePanel from './components/PatientProfilePanel.jsx'
import RecommendationList from './components/RecommendationList.jsx'
import TestDetailView from './components/TestDetailView.jsx'

function App() {
  const [profile, setProfile] = useState(() => getDefaultProfile(layer0Schema))
  const [submitted, setSubmitted] = useState(false)
  const [selectedTestId, setSelectedTestId] = useState(null)

  const canSubmit = isProfileSubmittable(layer0Schema, profile)
  const { tests, notes } = useMemo(
    () => (submitted ? getRecommendations(kb, profile) : { tests: [], notes: [] }),
    [submitted, profile],
  )
  const selectedTest = selectedTestId ? tests.find((t) => t.id === selectedTestId) : null

  function handleChange(field, value) {
    setProfile((prev) => ({ ...prev, [field]: value }))
  }

  function handleEditProfile() {
    setSelectedTestId(null)
    setSubmitted(false)
  }

  return (
    <div className="app">
      <div className="disclaimer">
        <span className="mk">DEMO</span>
        <span>
          <strong>Educational concept — not a clinical tool and not for use in patient care.</strong>{' '}
          Guideline-level snapshot ({kb.meta.snapshot}). Verify against current NCCN / ASCO / CAP guidance. Defer to
          a qualified clinician.
        </span>
      </div>

      <div className="eyebrow">Assay Navigator · {kb.meta.tumor_type}</div>
      <h1>Molecular Test-Ordering Support</h1>
      <p className="subtitle">
        Enter a patient profile and see which molecular tests to order, ranked, each with what the result would
        inform.
      </p>
      <p className="scope-note">
        <b>Recommends which tests to order — not treatment.</b> Drug names appear only to explain why a test
        matters; the treatment decision stays with the oncologist.
      </p>

      {!submitted ? (
        <div className="intake-wrap">
          <PatientProfilePanel
            profile={profile}
            onChange={handleChange}
            canSubmit={canSubmit}
            onSubmit={() => setSubmitted(true)}
          />
        </div>
      ) : selectedTest ? (
        <TestDetailView profile={profile} test={selectedTest} onBack={() => setSelectedTestId(null)} />
      ) : (
        <RecommendationList
          profile={profile}
          tests={tests}
          notes={notes}
          onSelectTest={setSelectedTestId}
          onEditProfile={handleEditProfile}
        />
      )}
    </div>
  )
}

export default App
