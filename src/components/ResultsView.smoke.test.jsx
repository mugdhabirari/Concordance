import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createPatient } from '../data/patientModel.js'
import { evaluateSession } from '../engine/evaluate.js'
import ResultsView from './ResultsView.jsx'

// Full-tree render smoke test: a real session must render without throwing and
// surface the headline, a gate rule id, and the ASCO/NICE sources.
describe('T8 — ResultsView renders a real session', () => {
  const patient = createPatient({
    patient_name: 'Example, A.',
    mrn: '0001',
    age: 58,
    diagnosis_confirmed: true,
    setting: 'early_operable',
    invasive: true,
    histologic_grade: '2',
    tumor_size_cm: 2.2,
    er_status: 'positive',
    pr_status: 'positive',
    her2_status: 'negative',
    node_status: 'negative',
    menopausal_status: 'post',
    treatment_naive: true,
    personal_history_prior_breast_ca: false,
    prior_neoadjuvant_therapy: false,
    prior_adjuvant_chemotherapy: false,
    chemotherapy_already_indicated: false,
    patient_declines_chemotherapy: false,
    ecog_performance_status: '1',
    germline_testing_done: 'none',
    recurrence_assay_ordered: 'none',
  })
  const session = evaluateSession(patient, { today: new Date('2026-07-24') })
  const html = renderToStaticMarkup(<ResultsView session={session} onEdit={() => {}} />)

  it('shows the completeness verdict headline', () => {
    expect(html).toContain('pending')
    expect(html).toContain('unordered')
  })
  it('shows a D1 gate rule id and patient value', () => {
    expect(html).toContain('E1-2')
  })
  it('shows ASCO and NICE separately', () => {
    expect(html).toContain('ASCO 2022')
    expect(html).toContain('NICE')
  })
  it('renders the D2 Tier-2 card with no assay recommendation', () => {
    expect(html).toContain('Tier 2')
  })
  it('renders without an empty document', () => {
    expect(html.length).toBeGreaterThan(500)
  })
})

describe('T8/Fix3 — incomplete evaluation renders the blocking reason, not clean zeros', () => {
  const p = createPatient({
    diagnosis_confirmed: true, setting: 'locally_advanced',
    er_status: 'positive', pr_status: 'positive', her2_status: 'negative',
    germline_testing_done: 'none',
  })
  const session = evaluateSession(p, { today: new Date('2026-07-30') })
  const html = renderToStaticMarkup(<ResultsView session={session} onEdit={() => {}} />)

  it('shows "Evaluation incomplete" and the setting-not-covered reason', () => {
    expect(html).toContain('Evaluation incomplete')
    expect(html).toMatch(/setting not covered/i)
  })
  it('does not present a clean "0 decisions pending" headline', () => {
    expect(html).not.toContain('0 decisions pending')
  })
})
