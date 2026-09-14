import { optionLabel, STATUS_LABEL, ELIGIBILITY_LABEL, FIT_LABEL } from './labels.js'
import { classifyWorkupDecision, WORKUP_STATUS } from '../engine/classifyWorkup.js'

// Results view (brief T8). A distinct screen, not a side panel. Layout:
//   1. Patient summary header
//   2. Completeness verdict — the headline
//   3. Consolidated order set, grouped by specimen type
//   4. Per-decision cards (already sorted omissions → HIGH urgency → routine)
//
// Every clinical statement carries its source id; ineligible tests show the
// failed gate inline; ASCO and NICE are shown separately; company claims are
// visually distinct from guideline positions.

function val(v) {
  if (v === true) return 'Yes'
  if (v === false) return 'No'
  if (v === null || v === undefined || v === 'unknown' || v === '') return 'unknown'
  return optionLabel(v)
}

function MetCell({ met }) {
  const cls = met === true ? 'met-yes' : met === false ? 'met-no' : 'met-unknown'
  const label = met === true ? 'met' : met === false ? 'not met' : 'unknown'
  return <span className={`met ${cls}`}>{label}</span>
}

function GateChecklist({ checklist }) {
  return (
    <table className="gate-table">
      <thead>
        <tr><th>Gate</th><th>Requirement</th><th>Patient value</th><th>Result</th></tr>
      </thead>
      <tbody>
        {checklist.map((g) => (
          <tr key={g.rule_id}>
            <td className="mono">{g.rule_id}</td>
            <td>{g.requirement}</td>
            <td className="mono">{String(g.patient_value)}</td>
            <td><MetCell met={g.met} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function FitBlock({ test }) {
  return (
    <div className="fit-block">
      <div className="fit-col">
        <span className="fit-src">ASCO 2022 · S4</span>
        <span className="fit-verdict">{FIT_LABEL[test.asco_fit] || test.asco_fit}</span>
      </div>
      <div className="fit-col">
        <span className="fit-src">NICE DG58/HTG719 · S5</span>
        <span className="fit-verdict">{FIT_LABEL[test.nice_fit] || test.nice_fit}</span>
      </div>
      {test.guidelines_disagree && (
        <div className="fit-disagree">Guidelines disagree — shown separately, not reconciled (G-5).</div>
      )}
    </div>
  )
}

function ClaimBlock({ claim }) {
  if (!claim || (!claim.company_claim && !claim.neutral_view)) return null
  return (
    <div className="claim-block">
      {claim.company_claim && (
        <div className="claim company-claim">
          <span className="claim-tag">Company claim</span>
          <span>{claim.company_claim}</span>
        </div>
      )}
      {claim.neutral_view && (
        <div className="claim neutral-claim">
          <span className="claim-tag">Neutral / guideline view</span>
          <span>{claim.neutral_view}</span>
        </div>
      )}
      {claim.source && <span className="src-note">Source: {claim.source}</span>}
    </div>
  )
}

function TestRow({ test }) {
  const eligClass = `elig-${test.eligibility.toLowerCase()}`
  return (
    <div className={`test-row ${eligClass}`}>
      <div className="test-head">
        <span className="test-name mono">{optionLabel(test.test_id)}</span>
        <span className={`elig-badge ${eligClass}`}>{ELIGIBILITY_LABEL[test.eligibility] || test.eligibility}</span>
        {test.specimen_required && <span className="specimen-note">{test.specimen_required}</span>}
        {typeof test.turnaround_days === 'number' && (
          <span className="turnaround">~{test.turnaround_days}d{test.timing_flag ? ' · may arrive late' : ''}</span>
        )}
      </div>

      {test.eligibility === 'NOT_ELIGIBLE' && (
        <div className="fail-inline">Failed gate <span className="mono">{test.failed_gate}</span> — {test.eligibility_reason}</div>
      )}

      <GateChecklist checklist={test.gate_checklist} />
      <FitBlock test={test} />
      <ClaimBlock claim={test.claim} />

      {test.timing_flag && <div className="timing-flag">{test.timing_reason}</div>}
      <div className="src-note">Sources: {test.kb_source_ids.join(', ')}</div>
    </div>
  )
}

function Tier2Body({ tier2 }) {
  if (!tier2) return null
  return (
    <div className="tier2-body">
      <p className="warn">
        A provisional trigger matched, but this decision's complete clinical criteria and
        test-selection guidance have not been implemented. Verify against current guidance.
      </p>
      <p className="tier2-note">{tier2.note}</p>
      {tier2.specimen_constraint && <p className="constraint"><strong>Specimen:</strong> {tier2.specimen_constraint}</p>}
      {tier2.modality && (
        <div className="modality">
          <strong>Modality ({tier2.modality.rule_id}):</strong> prefer {tier2.modality.preferred}
          <ul>{tier2.modality.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </div>
      )}
      {tier2.per_progression_reset && (
        <p className="constraint"><strong>Per-progression (G-8):</strong> {tier2.per_progression_reset.reason}</p>
      )}
      {tier2.consolidation && (
        <p className="constraint"><strong>Consolidation ({tier2.consolidation.rule_id}):</strong> {tier2.consolidation.reason}</p>
      )}
      {tier2.interchangeability_warning && <p className="warn">{tier2.interchangeability_warning}</p>}
      {tier2.disabled_criteria && (
        <p className="disabled-note"><strong>Not built:</strong> {tier2.disabled_criteria.rule} — {tier2.disabled_criteria.reason}</p>
      )}
      {tier2.guidance && (
        <div className="guidance-status">
          <strong>Detailed guidance:</strong>
          <ul>
            {Object.entries(tier2.guidance).map(([section, value]) => (
              <li key={section}><span className="mono">{section}</span>: {value.status === 'NOT_IMPLEMENTED' ? 'Detailed guidance not implemented' : value.status}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="tier-tag">Tier 2 — partially implemented, trigger only. No assay recommendation is made.</p>
    </div>
  )
}

const WORKUP_GROUPS = [
  { key: 'consider', label: 'Consider ordering', tone: 'consider' },
  { key: 'verify', label: 'Potential gap — verify', tone: 'verify' },
  { key: 'complete', label: 'Already complete', tone: 'complete' },
  { key: 'pending', label: 'Pending', tone: 'pending' },
  { key: 'needs-information', label: 'Needs more information', tone: 'information' },
  { key: 'not-applicable', label: 'Not currently applicable', tone: 'neutral' },
  { key: 'reassessment', label: 'May need reassessment', tone: 'reassessment' },
]

const WORKUP_GROUP_BY_STATUS = {
  [WORKUP_STATUS.CONSIDER_ORDERING]: 'consider',
  [WORKUP_STATUS.POTENTIAL_GAP_VERIFY]: 'verify',
  [WORKUP_STATUS.ALREADY_COMPLETE]: 'complete',
  [WORKUP_STATUS.PENDING]: 'pending',
  [WORKUP_STATUS.NEEDS_MORE_INFORMATION]: 'needs-information',
  [WORKUP_STATUS.NOT_APPLICABLE]: 'not-applicable',
  [WORKUP_STATUS.MAY_NEED_REASSESSMENT]: 'reassessment',
}

function traceLabel(trace) {
  const field = trace.field || 'record'
  return `${field}: ${val(trace.patient_value)}`
}

function rationaleFor(decision) {
  return decision.tier2?.per_progression_reset?.reason
    || decision.tier2?.note
    || decision.utility?.reason
    || decision.outside_scope_reason
    || decision.decision_question
}

function WorkupExplanation({ decision, actionable }) {
  const trace = decision.trigger_trace || []
  const satisfied = trace.filter((item) => item.met === true)
  const unsatisfied = trace.filter((item) => item.met === false)
  const unresolved = trace.filter((item) => item.met !== true && item.met !== false)
  const evidence = decision.kb_source_ids?.length
    ? decision.kb_source_ids.join(', ')
    : 'No linked evidence source in this prototype pathway'
  const rule = decision.provenance?.rule_id || decision.provenance?.id || `${decision.decision_id} pathway`

  return (
    <details className="workup-why">
      <summary>{actionable ? 'Why is this test being suggested?' : 'Why this result?'}</summary>
      <div className="workup-why-grid">
        <section>
          <h4>Patient facts</h4>
          {trace.length > 0 ? <ul>{trace.map((item, index) => <li key={`${item.field}-${index}`}>{traceLabel(item)}</li>)}</ul> : <p>No decision-specific facts were consumed after the global gate.</p>}
        </section>
        <section>
          <h4>Satisfied prerequisites</h4>
          {satisfied.length > 0 ? <ul>{satisfied.map((item, index) => <li key={`${item.condition}-${index}`}>{item.condition}</li>)}</ul> : <p>None recorded for the active pathway.</p>}
        </section>
        <section>
          <h4>Unsatisfied prerequisites</h4>
          {decision.missing_field && <p><span className="mono">{decision.missing_field}</span> is unknown.</p>}
          {unsatisfied.length > 0 && <ul>{unsatisfied.map((item, index) => <li key={`${item.condition}-${index}`}>{item.condition}</li>)}</ul>}
          {unresolved.length > 0 && <p>{unresolved.length} prerequisite{unresolved.length === 1 ? '' : 's'} unresolved.</p>}
          {!decision.missing_field && unsatisfied.length === 0 && unresolved.length === 0 && <p>None in the implemented portion of this pathway.</p>}
        </section>
        <section>
          <h4>Rule used</h4>
          <p className="mono">{rule}</p>
        </section>
        <section>
          <h4>Scientific rationale</h4>
          <p>{rationaleFor(decision)}</p>
        </section>
        <section>
          <h4>Evidence source</h4>
          <p className="mono">{evidence}</p>
        </section>
      </div>
    </details>
  )
}

function WorkupDecision({ decision, group, patient }) {
  const actionable = group.key === 'consider' || group.key === 'verify' || group.key === 'reassessment'
  const triggerOnly = decision.tier === 'TIER_2'
  const workupStatus = classifyWorkupDecision(decision, patient)
  return (
    <article
      className={`workup-decision tone-${group.tone}`}
      data-workup-decision={decision.decision_id}
      data-workup-status={workupStatus}
    >
      <div className="workup-decision-main">
        <span className="decision-id mono">{decision.decision_id}</span>
        <div>
          <h3>{decision.decision_title}</h3>
          <p>{decision.decision_question}</p>
        </div>
        <div className="workup-decision-meta">
          <span className={`workup-status tone-${group.tone}`}>{group.label}</span>
          <span>{triggerOnly ? 'Tier 2 · Trigger only' : 'Tier 1 · Implemented pathway'}</span>
        </div>
      </div>
      <WorkupExplanation decision={decision} actionable={actionable} />
    </article>
  )
}

function MolecularWorkup({ decisions, patient }) {
  const grouped = Object.fromEntries(WORKUP_GROUPS.map((group) => [group.key, []]))
  decisions.forEach((decision) => {
    const workupStatus = classifyWorkupDecision(decision, patient)
    grouped[WORKUP_GROUP_BY_STATUS[workupStatus]].push(decision)
  })

  return (
    <section className="molecular-workup" aria-labelledby="molecular-workup-title">
      <header className="molecular-workup-head">
        <div>
          <span className="diagnostic-kicker">Patient-specific result</span>
          <h2 id="molecular-workup-title">Patient-specific molecular workup</h2>
          <p>Each D1–D7 pathway appears once. Statuses reflect the current record and the pathway's implementation boundary—not an automatic order.</p>
        </div>
        <span className="physician-authority">Physician review and final ordering authority required</span>
      </header>

      <div className="workup-metrics" aria-label="Molecular workup status counts">
        {WORKUP_GROUPS.map((group) => (
          <div className={`workup-metric tone-${group.tone}`} key={group.key}>
            <strong>{grouped[group.key].length}</strong>
            <span>{group.label}</span>
          </div>
        ))}
      </div>

      <div className="workup-groups">
        {WORKUP_GROUPS.filter((group) => grouped[group.key].length > 0).map((group) => (
          <section className="workup-group" key={group.key}>
            <header>
              <h3>{group.label}</h3>
              <span>{grouped[group.key].length}</span>
            </header>
            {grouped[group.key].map((decision) => (
              <WorkupDecision key={decision.decision_id} decision={decision} group={group} patient={patient} />
            ))}
          </section>
        ))}
      </div>

      {decisions.some((decision) => decision.tier === 'TIER_2') && (
        <p className="workup-safety-note"><strong>Trigger-only boundary:</strong> D2–D7 can identify provisional pathway matches or missing facts, but their full clinical criteria are not implemented. No assay recommendation is made from a Tier‑2 trigger.</p>
      )}
    </section>
  )
}

function DecisionCard({ decision }) {
  const decisionStatus = decision.decision_status || decision.status
  const statusClass = `status-${decisionStatus.toLowerCase()}`
  return (
    <article className={`decision-card ${statusClass}${decision.omission_flag ? ' is-omission' : ''}`}>
      <div className="decision-head">
        <div>
          <span className="decision-id mono">{decision.decision_id}</span>
          <h3 className="decision-q">{decision.decision_question}</h3>
        </div>
        <div className="decision-badges">
          {decision.omission_flag && <span className="omission-badge">Confirmed omission</span>}
          {decision.potential_omission_flag && <span className="potential-badge">Potential omission — verify</span>}
          {decision.urgency === 'HIGH' && <span className="urgency-badge">HIGH urgency</span>}
          <span className={`status-badge ${statusClass}`}>{STATUS_LABEL[decisionStatus] || decisionStatus}</span>
          <span className="implementation-badge">{decision.implementation_status}</span>
        </div>
      </div>

      {decision.tier === 'TIER_1' && decision.utility && (
        <div className={`utility ${decision.utility.open ? 'util-open' : 'util-closed'}`}>
          <strong>Utility gate {decision.utility.rule_id}:</strong>{' '}
          {decision.utility.open === true ? 'decision is open — ' : decision.utility.open === false ? 'decision not open — ' : 'indeterminate — '}
          {decision.utility.reason}
        </div>
      )}

      {decisionStatus === 'NEEDS_INFORMATION' && (
        <div className="indeterminate-note">
          Needs information{decision.missing_field && <> — <span className="mono">{decision.missing_field}</span> is unknown</>}. The system never infers a missing value (G-1).
        </div>
      )}

      {decisionStatus === 'INDETERMINATE' && (
        <div className="indeterminate-note">
          Input is contradictory, malformed, or cannot be interpreted consistently{decision.invalid_field && <>: <span className="mono">{decision.invalid_field}</span></>}.
        </div>
      )}

      {decisionStatus === 'OUTSIDE_SCOPE' && (
        <div className="setting-note">{decision.outside_scope_reason}</div>
      )}

      {decision.tier === 'TIER_2' && decisionStatus === 'POTENTIALLY_PENDING' && <Tier2Body tier2={decision.tier2} />}

      {decision.tests && decision.tests.length > 0 && (
        <div className="tests">
          {decision.tests.map((t) => <TestRow key={t.test_id} test={t} />)}
        </div>
      )}
    </article>
  )
}

export default function ResultsView({ session, patient, onEdit }) {
  if (!session) return null
  const { patient_summary: ps, completeness_verdict: cv, order_set, tissue_conflicts, timing_risks, decisions, kb_version, evaluated_at } = session
  const confirmedOmissions = decisions.filter((d) => d.decision_status === 'PENDING' && d.omission_flag)
  const potentialOmissions = decisions.filter((d) => d.decision_status === 'POTENTIALLY_PENDING' && d.potential_omission_flag)
  const needsInformation = decisions.filter((d) => d.decision_status === 'NEEDS_INFORMATION')
  const outsideScope = decisions.filter((d) => d.decision_status === 'OUTSIDE_SCOPE')

  return (
    <section className="results molecular-results" aria-label="Molecular workup results">
      <div className="results-top">
        <button type="button" className="btn-back" onClick={onEdit}>← Edit patient</button>
        <span className="eval-stamp">Evaluated {evaluated_at.slice(0, 10)} · KB {kb_version.recurrence_assays}</span>
      </div>

      {/* 1. Patient summary */}
      <section className="patient-summary">
        <div className="ps-name">{ps.patient_name || 'Unnamed patient'} {ps.mrn && <span className="mono">· MRN {ps.mrn}</span>}</div>
        <div className="ps-facts">
          <span>Age {val(ps.age)}</span>
          <span>Subtype <strong className="mono">{ps.subtype}</strong> <em>(derived)</em></span>
          <span>Setting {val(ps.setting)}</span>
          <span>Menopausal {val(ps.menopausal_status)}</span>
          <span>Nodes {val(ps.node_status)}</span>
          <span>Chemotherapy feasibility {val(ps.chemotherapy_feasibility)}</span>
          <span>ER {val(ps.receptors.er)} / PR {val(ps.receptors.pr)} / HER2 {val(ps.receptors.her2)}</span>
        </div>
      </section>

      <MolecularWorkup decisions={decisions} patient={patient} />

      {/* 2. Confirmed, potential, missing-information, and outside-scope findings remain
          separate. Provisional Tier-2 triggers never inflate confirmed omissions. */}
      <section className={`verdict${cv.fully_evaluated ? '' : ' verdict-incomplete'}`}>
        <div className="verdict-headline">{cv.headline}</div>
        <div className="verdict-parts">
          <span className="vp vp-omission"><span className="vp-n">{cv.confirmed_omissions}</span> confirmed omissions</span>
          <span className="vp"><span className="vp-n">{cv.potential_omissions}</span> potential omissions</span>
          <span className="vp"><span className="vp-n">{cv.needs_information}</span> need information</span>
          <span className="vp"><span className="vp-n">{cv.outside_scope}</span> outside scope</span>
          <span className="vp"><span className="vp-n">{cv.timing_risks}</span> timing risks</span>
          <span className="vp"><span className="vp-n">{cv.tissue_conflicts}</span> tissue conflicts</span>
        </div>
        <div className="finding-groups">
          <div><strong>Confirmed omissions:</strong> {confirmedOmissions.map((d) => d.decision_id).join(', ') || 'none'}</div>
          <div><strong>Potential omissions requiring verification:</strong> {potentialOmissions.map((d) => d.decision_id).join(', ') || 'none'}</div>
          <div><strong>Decisions needing more information:</strong> {needsInformation.map((d) => d.decision_id).join(', ') || 'none'}</div>
          <div><strong>Unsupported or outside-scope decisions:</strong> {outsideScope.map((d) => d.decision_id).join(', ') || 'none'}</div>
        </div>
        {cv.blocking_reasons.length > 0 && (
          <ul className="verdict-blockers">
            {cv.blocking_reasons.map((reason, index) => <li key={index}>{reason}</li>)}
          </ul>
        )}
      </section>

      {/* 3. Consolidated order set */}
      {order_set.length > 0 && (
        <section className="order-set">
          <h2 className="section-title">Confirmed proposed order set</h2>
          <p className="section-sub">Only fully supported confirmed recommendations appear here. Tier-2 findings remain in the verification review above.</p>
          <div className="order-grid">
            {order_set.map((o) => (
              <div className="order-bucket" key={o.specimen_bucket}>
                <div className="bucket-name mono">{o.specimen_bucket}</div>
                <div className="bucket-label">{o.label}</div>
                <div className="bucket-decisions">Decisions: {o.decisions.join(', ')}</div>
                {typeof o.combined_turnaround_days === 'number' && (
                  <div className="bucket-turnaround">Combined turnaround ≈ {o.combined_turnaround_days}d (parallel)</div>
                )}
                {o.notes.map((n, i) => <div className="bucket-note" key={i}>{n}</div>)}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tissue conflicts + timing risks */}
      {tissue_conflicts.length > 0 && (
        <section className="conflicts">
          <h2 className="section-title">Tissue conflicts</h2>
          {tissue_conflicts.map((c, i) => (
            <div className="conflict" key={i}>
              <p>{c.message}</p>
              <p className="conflict-detail">
                ctDNA-eligible subset: <span className="mono">{c.ctdna_eligible_subset.join(', ') || 'none'}</span> ·
                {' '}genuinely tissue-required (IHC-only): <span className="mono">{c.tissue_required.join(', ') || 'none'}</span>
              </p>
            </div>
          ))}
        </section>
      )}

      {timing_risks.length > 0 && (
        <section className="timing-risks">
          <h2 className="section-title">Timing risks</h2>
          <ul>
            {timing_risks.map((t) => (
              <li key={t.decision_id}><span className="mono">{t.decision_id}</span> — {t.note} ({t.flagged_tests?.join(', ')})</li>
            ))}
          </ul>
        </section>
      )}

      {/* 4. Per-decision cards */}
      <section className="decisions technical-decisions">
        <h2 className="section-title">Detailed decision trace</h2>
        <p className="section-sub">Technical evaluator output, implementation status, test-level gates, and source references.</p>
        {decisions.map((d) => <DecisionCard key={d.decision_id} decision={d} />)}
      </section>

      <footer className="results-foot">
        Concordance matches the spec as written. Clinical validity requires human review.
        Educational concept — not for patient care.
      </footer>
    </section>
  )
}
