import ScenarioLine from './ScenarioLine.jsx'
import RecurrenceAssayComparison from './RecurrenceAssayComparison.jsx'

function TestDetailView({ profile, test, onBack }) {
  return (
    <div className="panel detail-panel">
      <button type="button" className="back-btn" onClick={onBack}>
        ← Back to test list
      </button>

      <div className="detail-header">
        <div className="eyebrow">Test detail</div>
        <h2 className="detail-title">{test.order}</h2>
        <div className="detects">{test.detects}</div>
        <div className="detail-meta-row">
          <span className={`tier ${test.tier}`}>{test.tier}</span>
          <span className="meta">
            {test.timing} · {test.modality}
          </span>
        </div>
      </div>

      <div className="informs">
        <span className="arrow">→</span>
        <span className="txt">Result informs: {test.informs}</span>
      </div>
      <div className="why">
        <span className="lbl">Why order it</span>
        {test.why}
      </div>

      <div className="detail-profile">
        <div className="control-label">Patient profile</div>
        <ScenarioLine profile={profile} />
      </div>

      {test.id === 'recurrence_assay' ? (
        <RecurrenceAssayComparison profile={profile} />
      ) : (
        <div className="comparison-placeholder">Product comparison for this test type will go here.</div>
      )}
    </div>
  )
}

export default TestDetailView
