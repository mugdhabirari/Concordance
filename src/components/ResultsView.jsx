// Results view — minimal stub for T7. Full layout is built in T8.
export default function ResultsView({ session, onEdit }) {
  if (!session) return null
  return (
    <main className="app-main">
      <button type="button" className="btn-back" onClick={onEdit}>← Edit patient</button>
      <h2>{session.completeness_verdict.headline}</h2>
      <p className="build-note">Full results layout is built in T8.</p>
    </main>
  )
}
