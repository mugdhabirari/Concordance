import TestCard from './TestCard.jsx'
import ScenarioLine from './ScenarioLine.jsx'

function RecommendationList({ profile, tests, notes, onSelectTest, onEditProfile }) {
  const nIndicated = tests.filter((t) => t.tier === 'indicated').length

  return (
    <div className="panel">
      <button type="button" className="back-btn" onClick={onEditProfile}>
        ← Edit patient profile
      </button>

      <div className="res-head">
        <span className="res-title">Tests to order</span>
        <span className="res-count">
          {tests.length} test{tests.length !== 1 ? 's' : ''} · {nIndicated} indicated
        </span>
      </div>
      <ScenarioLine profile={profile} />

      <div className="cascade">
        {tests.map((t) => (
          <TestCard key={t.id} test={t} onOpen={() => onSelectTest(t.id)} />
        ))}
      </div>

      {notes.length > 0 && (
        <div className="notes">
          {notes.map((n, i) => (
            <div className="note-flag" key={i}>
              <span className="ico">!</span>
              <span>{n}</span>
            </div>
          ))}
        </div>
      )}

      <div className="legend">
        <span className="leg">
          <span className="sw sw-indicated"></span>Indicated
        </span>
        <span className="leg">
          <span className="sw sw-consider"></span>Consider
        </span>
        <span className="leg muted">Click a card to open its test detail</span>
      </div>
    </div>
  )
}

export default RecommendationList
