import { DIAGNOSTIC_CHECK_STATUS, DIAGNOSTIC_UNKNOWN } from '../diagnostics/diagnosticCase.js'
import { DIAGNOSTIC_SOURCES } from '../diagnostics/diagnosticEvidence.js'

function displayValue(value) {
  if (value === DIAGNOSTIC_UNKNOWN || value === null || value === undefined || value === '') return 'Unknown'
  if (value === true) return 'Yes'
  if (value === false) return 'No'
  return String(value).replaceAll('_', ' ')
}

function statusLabel(status) {
  return String(status || '').replaceAll('_', ' ')
}

function statusClass(status) {
  return `diagnostic-status-${String(status || '').toLowerCase()}`
}

function SourceList({ sourceIds }) {
  const sources = sourceIds
    .map((sourceId) => DIAGNOSTIC_SOURCES.find((source) => source.source_id === sourceId))
    .filter(Boolean)
  return (
    <div className="diagnostic-provenance">
      <span className="diagnostic-provenance-label">Provenance</span>
      <div className="diagnostic-source-list">
        {sources.map((source) => (
          <a href={source.url} target="_blank" rel="noreferrer" key={source.source_id}>
            <span className="mono">{source.source_id}</span> · {source.organization}
          </a>
        ))}
      </div>
      <span className="diagnostic-source-state">Source registry: UNVERIFIED · rule status: NOT CLINICALLY REVIEWED</span>
    </div>
  )
}

function FactsTable({ facts }) {
  if (!facts || facts.length === 0) return null
  return (
    <div className="diagnostic-facts-table">
      <div className="diagnostic-facts-row diagnostic-facts-head"><span>Input fact</span><span>Value</span></div>
      {facts.map((item) => (
        <div className="diagnostic-facts-row" key={item.path}>
          <span className="mono">{item.path}</span>
          <span className={item.value === DIAGNOSTIC_UNKNOWN ? 'fact-unknown' : ''}>{displayValue(item.value)}</span>
        </div>
      ))}
    </div>
  )
}

function CheckCard({ check }) {
  const hasIssues = check.missing_fields.length > 0 || check.conflicting_fields.length > 0 || check.review_flags.length > 0
  return (
    <article id={`check-${check.check_id}`} className={`diagnostic-check-card ${statusClass(check.status)}`}>
      <div className="diagnostic-check-head">
        <div>
          <span className="diagnostic-rule-id mono">{check.check_id}</span>
          <h3>{check.title}</h3>
        </div>
        <span className={`diagnostic-check-status ${statusClass(check.status)}`}>{statusLabel(check.status)}</span>
      </div>
      <p className="diagnostic-check-question">{check.question}</p>
      <p className="diagnostic-check-summary">{check.summary}</p>
      {hasIssues && (
        <div className="diagnostic-check-action"><strong>Review action</strong><span>{check.action}</span></div>
      )}
      {check.missing_fields.length > 0 && (
        <div className="diagnostic-inline-list missing-list"><strong>Missing or unresolved</strong><span>{check.missing_fields.join(' · ')}</span></div>
      )}
      {check.conflicting_fields.length > 0 && (
        <div className="diagnostic-inline-list conflict-list"><strong>Conflicting</strong><span>{check.conflicting_fields.join(' · ')}</span></div>
      )}
      {check.review_flags.length > 0 && (
        <div className="diagnostic-inline-list review-list">
          <strong>Review flags</strong>
          <ul>{check.review_flags.map((flag) => <li key={`${flag.field}-${flag.reason}`}>{flag.reason}</li>)}</ul>
        </div>
      )}
      <details className="diagnostic-check-details">
        <summary>View inputs and provenance</summary>
        <div className="diagnostic-check-details-body">
          <FactsTable facts={check.facts} />
          <SourceList sourceIds={check.provenance.source_ids} />
        </div>
      </details>
    </article>
  )
}

function ReviewQueue({ checks }) {
  const attentionCount = checks.filter((check) => check.status !== DIAGNOSTIC_CHECK_STATUS.SATISFIED).length
  const attentionLabel = `${attentionCount} ${attentionCount === 1 ? 'check needs' : 'checks need'} attention`
  return (
    <section className="diagnostic-review-queue" aria-labelledby="review-queue-title">
      <div className="review-queue-head">
        <div>
          <span className="diagnostic-kicker">POINT-OF-REVIEW WORKLIST</span>
          <h2 id="review-queue-title">Review queue</h2>
          <p>Five deterministic checks in fixed evaluator order. Use Review details for each check’s inputs and source trace.</p>
        </div>
        <div className={`review-queue-count${attentionCount > 0 ? ' has-attention' : ''}`}>
          <strong>{attentionLabel}</strong>
          <span>{checks.length} checks reviewed</span>
        </div>
      </div>
      <div className="review-queue-list" role="list">
        {checks.map((check) => {
          const needsAttention = check.status !== DIAGNOSTIC_CHECK_STATUS.SATISFIED
          return (
            <div className={`review-queue-row${needsAttention ? ' needs-attention' : ''}`} role="listitem" key={check.check_id}>
              <span className="review-queue-mark" aria-hidden="true">{needsAttention ? '!' : '✓'}</span>
              <span className="review-queue-rule mono">{check.check_id}</span>
              <span className="review-queue-copy">
                <strong>{check.title}</strong>
                <small>{needsAttention ? check.action : check.summary}</small>
              </span>
              <span className={`diagnostic-check-status ${statusClass(check.status)}`}>{statusLabel(check.status)}</span>
              <a href={`#check-${check.check_id}`} aria-label={`Review details for ${check.title}`}>Review details <span aria-hidden="true">→</span></a>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Metric({ value, label, tone = '' }) {
  return (
    <div className={`diagnostic-metric ${tone}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

export default function DiagnosticResultsView({ result, onEdit }) {
  if (!result) return null
  const { summary, patient_summary: patient, blocking_findings, missing_fields, conflicting_fields, review_flags } = result
  const evaluatedLabel = result.evaluated_at ? result.evaluated_at.slice(0, 10) : 'not timestamped'
  return (
    <div className="diagnostic-results" aria-live="polite">
      <div className="results-top diagnostic-results-top">
        <button type="button" className="btn-back" onClick={onEdit}>← Edit diagnostic case</button>
        <span className="eval-stamp mono">Evaluated {evaluatedLabel} · {result.pathway_version}</span>
      </div>

      <section className={`diagnostic-hero ${statusClass(result.readiness_status)}`}>
        <div className="diagnostic-hero-copy">
          <span className="diagnostic-kicker">Review summary · {result.pathway_version}</span>
          <h1>{result.headline}</h1>
          <p>Deterministic documentation review for a newly diagnosed breast-cancer case. This is not a diagnosis, staging calculation, or treatment recommendation.</p>
        </div>
        <div className="diagnostic-hero-status">
          <span className="diagnostic-status-label">READINESS STATUS</span>
          <strong>{statusLabel(result.readiness_status)}</strong>
        </div>
        <div className="diagnostic-metrics">
          <Metric value={`${summary.satisfied} / ${summary.checks_total}`} label="checks satisfied" />
          <Metric value={summary.missing} label="missing facts" tone={summary.missing > 0 ? 'metric-warning' : ''} />
          <Metric value={summary.conflicts} label="conflicts" tone={summary.conflicts > 0 ? 'metric-danger' : ''} />
          <Metric value={summary.review_required} label="review flags" tone={summary.review_required > 0 ? 'metric-review' : ''} />
        </div>
      </section>

      {blocking_findings.length === 0 && (
        <section className="diagnostic-clear-state" aria-label="Blocking findings">
          <span className="clear-state-mark" aria-hidden="true">✓</span>
          <div>
            <strong>No blocking findings</strong>
            <span>All five documentation checks are satisfied. Review the trace before relying on this output.</span>
          </div>
        </section>
      )}

      <section className="diagnostic-patient-strip">
        <div>
          <span className="diagnostic-kicker">CASE</span>
          <strong>{patient.display_name || 'Unnamed synthetic case'}</strong>
          {patient.mrn && <span className="mono">MRN {patient.mrn}</span>}
        </div>
        <div className="patient-strip-facts">
          <span><small>Primary</small>{displayValue(patient.primary_site)}</span>
          <span><small>Disease</small>{displayValue(patient.disease_type)}</span>
          <span><small>Histology</small>{displayValue(patient.histology)}</span>
          <span><small>Stage group</small>{displayValue(patient.stage_group)}</span>
          <span><small>ER / PR / HER2</small>{displayValue(patient.biomarkers.er)} / {displayValue(patient.biomarkers.pr)} / {displayValue(patient.biomarkers.her2)}</span>
        </div>
      </section>

      <ReviewQueue checks={result.checks} />

      {blocking_findings.length > 0 && (
        <section className="diagnostic-queue diagnostic-queue-blocking">
          <div className="diagnostic-queue-head"><span className="diagnostic-kicker">ACTION QUEUE</span><h2>Blocking findings</h2></div>
          <div className="diagnostic-queue-list">
            {blocking_findings.map((finding) => (
              <div className="diagnostic-queue-item" key={finding.check_id}>
                <span className="mono">{finding.check_id}</span>
                <strong>{finding.title}</strong>
                <span>{finding.action}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {missing_fields.length > 0 && (
        <section className="diagnostic-queue diagnostic-queue-missing">
          <div className="diagnostic-queue-head"><span className="diagnostic-kicker">RECORD GAPS</span><h2>Missing information</h2></div>
          <p>These fields were not resolved. Unknown, pending, not-performed, and indeterminate are not interchangeable.</p>
          <div className="diagnostic-chip-list">{missing_fields.map((field) => <span className="diagnostic-chip" key={field}>{field}</span>)}</div>
        </section>
      )}

      {conflicting_fields.length > 0 && (
        <section className="diagnostic-queue diagnostic-queue-conflict">
          <div className="diagnostic-queue-head"><span className="diagnostic-kicker">DATA QUALITY</span><h2>Conflicting facts</h2></div>
          <p>Concordance does not choose between incompatible report values. Reconcile these fields against the source record.</p>
          <div className="diagnostic-chip-list">{conflicting_fields.map((field) => <span className="diagnostic-chip" key={field}>{field}</span>)}</div>
        </section>
      )}

      {review_flags.length > 0 && (
        <section className="diagnostic-queue diagnostic-queue-review">
          <div className="diagnostic-queue-head"><span className="diagnostic-kicker">CLINICAL REVIEW</span><h2>Review flags</h2></div>
          <div className="diagnostic-queue-list">
            {review_flags.map((flag) => (
              <div className="diagnostic-queue-item" key={`${flag.check_id}-${flag.field}`}>
                <span className="mono">{flag.field}</span>
                <span>{flag.reason}</span>
                <strong>{flag.action}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="diagnostic-checks-section">
        <div className="diagnostic-section-head">
          <div><span className="diagnostic-kicker">RULE EVALUATION</span><h2>Five diagnostic-readiness checks</h2></div>
          <p>Each check is independent, deterministic, and traceable to its inputs.</p>
        </div>
        <div className="diagnostic-check-grid">
          {result.checks.map((check) => <CheckCard key={check.check_id} check={check} />)}
        </div>
      </section>

      <section className="diagnostic-trace-section">
        <div className="diagnostic-section-head">
          <div><span className="diagnostic-kicker">AUDIT TRAIL</span><h2>Decision trace</h2></div>
          <p>Input values are echoed so a reviewer can see why each check reached its status.</p>
        </div>
        <div className="diagnostic-trace-table">
          <div className="diagnostic-trace-row diagnostic-trace-head"><span>Rule</span><span>Outcome</span><span>Source IDs</span></div>
          {result.decision_trace.map((trace) => (
            <div className="diagnostic-trace-row" key={trace.rule_id}>
              <span className="mono">{trace.rule_id}</span>
              <span className={`diagnostic-trace-outcome ${statusClass(trace.outcome)}`}>{statusLabel(trace.outcome)}</span>
              <span className="mono">{trace.provenance.source_ids.join(', ') || 'none'}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="diagnostic-boundary">
        <div>
          <span className="diagnostic-kicker">SYSTEM BOUNDARY</span>
          <h2>Review before relying on this output</h2>
          <p>{result.inference_warnings.join(' ')} Stage group is a documented input; the evaluator does not calculate stage from T/N/M.</p>
        </div>
        <div className="diagnostic-boundary-stamp">
          <strong>NOT CLINICALLY REVIEWED</strong>
          <span>Source registry: {result.source_registry.status}</span>
          <span>Educational/local prototype</span>
        </div>
      </section>

      <footer className="results-foot">Concordance evaluates documentation readiness only. It does not replace a pathologist, radiologist, oncologist, tumor board, or current clinical guidance.</footer>
    </div>
  )
}
