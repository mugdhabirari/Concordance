import recurrenceKb from '../data/recurrenceAssaysKb.js'
import { getFitSignals, VERDICT_META } from '../data/recurrenceAssayFit.js'
import { getEligibility } from '../data/recurrenceAssayEligibility.js'

const PRIMARY_TEST_IDS = ['oncotype_dx', 'prosigna', 'mammaprint']

// Which KB source code is each test's own company/vendor source, per
// meta.sources (S1 = Prosigna's site, S2 = Exact Sciences/Oncotype, S3 =
// Agendia/MammaPrint) — used only to flag a field as company-sourced.
const COMPANY_SOURCE = {
  oncotype_dx: 'S2',
  prosigna: 'S1',
  mammaprint: 'S3',
}

// Ranks eligible tests by the more favorable of their two guideline
// verdicts (lower is better) — a presentation-order decision, not a new
// clinical claim; the verdicts themselves still come from getFitSignals.
const TONE_RANK = { good: 0, caution: 1, neutral: 2, bad: 3 }

function byId(id) {
  return recurrenceKb.tests.find((t) => t.id === id)
}

function sourceKind(sourceStr, companyCode) {
  if (!sourceStr) return 'unsourced'
  const codes = sourceStr.split(',').map((s) => s.trim())
  const hasCompany = codes.includes(companyCode)
  const hasOther = codes.some((c) => c !== companyCode)
  if (hasCompany && hasOther) return 'mixed'
  if (hasCompany) return 'company'
  return 'neutral'
}

function sourceTitle(sourceStr) {
  if (!sourceStr) return ''
  return sourceStr
    .split(',')
    .map((s) => s.trim())
    .map((code) => `${code}: ${recurrenceKb.meta.sources[code] || code}`)
    .join(' · ')
}

function SourceTag({ sourceStr, companyCode }) {
  if (!sourceStr) return null
  const kind = sourceKind(sourceStr, companyCode)
  return (
    <span className={`src-tag src-${kind}`} title={sourceTitle(sourceStr)}>
      {kind === 'company' && 'company source · '}
      {kind === 'mixed' && 'company + guideline · '}
      {sourceStr}
    </span>
  )
}

function Field({ label, sourceStr, companyCode, children }) {
  return (
    <div className="compare-field">
      <div className="compare-field-label">{label}</div>
      <div className="compare-field-value">{children}</div>
      <SourceTag sourceStr={sourceStr} companyCode={companyCode} />
    </div>
  )
}

function ProgPredictive({ test, companyCode }) {
  const pp = test.prognostic_predictive
  if (!pp) return null
  return (
    <div className="compare-field">
      <div className="compare-field-label">Prognostic / predictive</div>
      <div className="claim-block claim-company">
        <span className="claim-tag">Company claim</span>
        {pp.claim}
      </div>
      {pp.neutral_view && (
        <div className="claim-block claim-neutral">
          <span className="claim-tag claim-tag-neutral">Neutral / guideline view</span>
          {pp.neutral_view}
        </div>
      )}
      <SourceTag sourceStr={pp.source} companyCode={companyCode} />
    </div>
  )
}

function FitBadge({ guideline, fit }) {
  const meta = VERDICT_META[fit.verdict] || { label: fit.verdict, tone: 'neutral' }
  return (
    <div className={`fit-badge fit-${meta.tone}`} title={fit.detail || ''}>
      <span className="fit-guideline">{guideline}</span>
      <span className="fit-verdict">{meta.label}</span>
    </div>
  )
}

function FitRow({ testId, profile }) {
  const { asco, nice } = getFitSignals(recurrenceKb, testId, profile)
  return (
    <div className="compare-field">
      <div className="compare-field-label">Fit for this patient</div>
      <div className="fit-row">
        <FitBadge guideline="ASCO 2022" fit={asco} />
        <FitBadge guideline="NICE DG58 / HTG719" fit={nice} />
      </div>
    </div>
  )
}

function EligibilityBanner({ eligibility }) {
  if (eligibility.eligible) {
    return (
      <div className="eligibility-banner eligibility-eligible">
        <span className="eligibility-tag">Eligible</span>
      </div>
    )
  }
  return (
    <div className="eligibility-banner eligibility-ineligible">
      <span className="eligibility-tag">Not eligible</span>
      <ul className="eligibility-reasons">
        {eligibility.failedGates.map((g, i) => (
          <li key={i}>{g.text}</li>
        ))}
      </ul>
    </div>
  )
}

function ProductCard({ id, profile, eligibility }) {
  const test = byId(id)
  const companyCode = COMPANY_SOURCE[id]
  if (!test) return null

  const method = test.method || {}
  const reports = test.reports || {}
  const regulatory = test.regulatory || {}
  const population = test.validated_population || {}

  return (
    <div className={`compare-card${eligibility.eligible ? '' : ' ineligible'}`}>
      <div className="compare-card-head">
        <div className="compare-name">{test.name}</div>
        <div className="compare-company">{test.company}</div>
      </div>

      <EligibilityBanner eligibility={eligibility} />

      <Field label="Method" sourceStr={method.source} companyCode={companyCode}>
        {method.genes}
        {method.platform && ` · ${method.platform}`}
        {method.specimen && <div className="compare-sub">{method.specimen}</div>}
      </Field>

      <Field label="Score" sourceStr={reports.source} companyCode={companyCode}>
        {reports.score}
        {reports.risk_bands && <div className="compare-sub">Risk bands: {reports.risk_bands}</div>}
        {reports.cutoff && <div className="compare-sub">Cutoff: {reports.cutoff}</div>}
        {reports.example_values && <div className="compare-sub">{reports.example_values}</div>}
        {reports.ultralow_note && <div className="compare-sub">{reports.ultralow_note}</div>}
      </Field>

      <Field label="Regulatory status" sourceStr={regulatory.source} companyCode={companyCode}>
        {regulatory.status}
        {regulatory.fda_label && <div className="compare-sub">FDA label: {regulatory.fda_label}</div>}
        {regulatory.ce_label && <div className="compare-sub">CE label: {regulatory.ce_label}</div>}
      </Field>

      <Field label="Validated population" sourceStr={population.source} companyCode={companyCode}>
        {population.disease}
        {population.nodes && `; ${population.nodes}`}
        {population.design_note && <div className="compare-sub">{population.design_note}</div>}
        {population.design_limit && <div className="compare-sub">{population.design_limit}</div>}
      </Field>

      <ProgPredictive test={test} companyCode={companyCode} />

      <FitRow testId={id} profile={profile} />
    </div>
  )
}

function rankScore(kb, testId, profile) {
  const { asco, nice } = getFitSignals(kb, testId, profile)
  const ascoRank = TONE_RANK[VERDICT_META[asco.verdict]?.tone ?? 'neutral']
  const niceRank = TONE_RANK[VERDICT_META[nice.verdict]?.tone ?? 'neutral']
  return Math.min(ascoRank, niceRank)
}

function RecurrenceAssayComparison({ profile }) {
  const concept = recurrenceKb.cross_cutting_concepts.prognostic_vs_predictive

  // Eligibility gates apply first (per eligibility_gates_model — eligibility
  // is prior to and distinct from guideline fit); only eligible tests get
  // ranked by guideline favorability, and ineligible ones always sort last.
  const ranked = PRIMARY_TEST_IDS.map((id) => ({
    id,
    eligibility: getEligibility(recurrenceKb, id, profile),
  })).sort((a, b) => {
    if (a.eligibility.eligible !== b.eligibility.eligible) return a.eligibility.eligible ? -1 : 1
    if (!a.eligibility.eligible) return 0
    return rankScore(recurrenceKb, a.id, profile) - rankScore(recurrenceKb, b.id, profile)
  })

  return (
    <div className="compare-wrap">
      <div className="concept-note">
        <div className="concept-note-title">Prognostic vs. predictive</div>
        <p>
          <b>Prognostic:</b> {concept.prognostic}
        </p>
        <p>
          <b>Predictive:</b> {concept.predictive}
        </p>
        <p className="concept-verdict">{concept.neutral_verdict}</p>
      </div>

      <div className="compare-grid">
        {ranked.map(({ id, eligibility }) => (
          <ProductCard key={id} id={id} profile={profile} eligibility={eligibility} />
        ))}
      </div>
    </div>
  )
}

export default RecurrenceAssayComparison
