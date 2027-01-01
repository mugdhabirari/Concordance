import { FIELD_BY_KEY } from '../data/patientModel.js'
import { optionLabel, POSITION_LABEL, VERDICT_LABEL } from './labels.js'

// Results, in the order a busy oncologist needs them: who the patient is, the one-line
// answer, then each test in plain words. Reasons sit under the test. Sources are one click
// away. No internal rule codes appear on this screen.

const OPEN_GROUPS = ['MISSING', 'REPEAT', 'CANT_TELL', 'WAITING', 'NOT_COVERED', 'DONE']
const QUIET_GROUPS = ['NOT_NEEDED', 'NOT_YET_RECOMMENDED']

const known = (value) => value !== null && value !== undefined && value !== '' && value !== 'unknown'

function PatientHeader({ session }) {
  const { cancer, patient_summary: p, situation, cancer_type: type } = session
  const facts = [
    known(p.age) && `Age ${p.age}`,
    type.label || (type.need && `Type not settled: needs ${type.need}`),
    situation.label,
    ...p.facts.filter((fact) => known(fact.value)).map(({ key, prefix, value, as_written: asWritten }) => {
      const text = optionLabel(value, FIELD_BY_KEY[key])
      return prefix ? `${prefix}: ${asWritten ? text : text.toLowerCase()}` : text
    }),
  ].filter(Boolean)
  return (
    <section className="patient-summary">
      {cancer.label && <p className={`cancer-tag is-${cancer.id}`}>{cancer.label}</p>}
      <h1 className="ps-name">
        {p.patient_name || 'Unnamed patient'}
        {p.mrn && <span className="rv-mrn">MRN {p.mrn}</span>}
      </h1>
      <ul className="rv-facts">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
    </section>
  )
}

function Comparison({ rows }) {
  return (
    <div className="rv-compare">
      <table>
        <caption>What each guideline says for this patient. Listed side by side, not ranked.</caption>
        <thead>
          <tr><th scope="col">Test</th><th scope="col">ASCO 2022</th><th scope="col">NICE 2024</th><th scope="col">Note</th></tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row">{row.name}</th>
              <td>{POSITION_LABEL[row.asco] || row.asco}</td>
              <td>{POSITION_LABEL[row.nice] || row.nice}</td>
              <td>{[row.disagree && 'The guidelines disagree.', row.limit].filter(Boolean).join(' ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Finding({ finding }) {
  const acting = finding.verdict === 'MISSING' || finding.verdict === 'REPEAT'
  return (
    <li className="rv-item">
      <h3 className="rv-test">
        {finding.test}
        {finding.note && <span className="rv-note"> ({finding.note})</span>}
      </h3>
      <p className="rv-reason">
        {finding.reason}
        {finding.decides && finding.verdict !== 'DONE' && finding.verdict !== 'NOT_NEEDED' && (
          <> It helps decide {finding.decides}.</>
        )}
      </p>
      {acting && finding.sample && <p className="rv-sample">Sample: {finding.sample}.</p>}
      {(finding.sources.length > 0 || finding.comparison) && (
        <details className="rv-more">
          <summary>{finding.comparison ? 'Compare tests and see sources' : 'Sources'}</summary>
          {finding.comparison && <Comparison rows={finding.comparison} />}
          <ul className="rv-sources">
            {finding.sources.map((source) => (
              <li key={source.source_id}>
                {source.organization && <strong>{source.organization}: </strong>}
                <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  )
}

function Group({ verdict, findings }) {
  if (findings.length === 0) return null
  return (
    <section className={`rv-group rv-${verdict.toLowerCase()}`}>
      <h2 className="rv-group-title">
        {VERDICT_LABEL[verdict]} <span className="rv-count">{findings.length}</span>
      </h2>
      <ul className="rv-list">{findings.map((finding) => <Finding key={finding.row_id} finding={finding} />)}</ul>
    </section>
  )
}

export default function ResultsView({ session, onEdit, onPrint }) {
  if (!session) return null
  const { findings, headline, fully_evaluated: complete, kb_version: version, evaluated_at: evaluatedAt } = session
  const inGroup = (verdict) => findings.filter((finding) => finding.verdict === verdict)
  const quiet = QUIET_GROUPS.filter((verdict) => inGroup(verdict).length > 0)

  return (
    <main className="app-main results">
      <div className="results-top">
        <button type="button" className="btn-back" onClick={onEdit}>← Edit patient</button>
        {onPrint && <button type="button" className="btn-back" onClick={onPrint}>Print</button>}
      </div>

      <PatientHeader session={session} />
      <p className={`rv-headline${complete ? '' : ' is-incomplete'}`} role="status">{headline}</p>

      {OPEN_GROUPS.map((verdict) => <Group key={verdict} verdict={verdict} findings={inGroup(verdict)} />)}
      {quiet.length > 0 && (
        <details className="rv-quiet">
          <summary>Checked and not suggested ({quiet.reduce((n, verdict) => n + inGroup(verdict).length, 0)})</summary>
          {quiet.map((verdict) => <Group key={verdict} verdict={verdict} findings={inGroup(verdict)} />)}
        </details>
      )}

      <footer className="results-foot">
        Checked on {new Date(evaluatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} against the {version.evidence} {session.cancer.label ? `${session.cancer.label.toLowerCase()} ` : ''}test table. No oncologist has reviewed
        this table yet. Educational concept, not for patient care. The oncologist decides what to order.
      </footer>
    </main>
  )
}
