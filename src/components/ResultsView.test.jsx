import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createPatient } from '../data/patientModel.js'
import { createExamplePatient, EXAMPLE_PATIENTS } from '../data/examplePatients.js'
import { evaluateSession } from '../engine/evaluate.js'
import ResultsView from './ResultsView.jsx'

const today = new Date('2026-12-31T12:00:00Z')
const render = (patient) => renderToStaticMarkup(
  <ResultsView session={evaluateSession(patient, { today })} onEdit={() => {}} />,
)
const words = (html) => html.replace(/<[^>]+>/g, ' ')

describe('results screen', () => {
  it('puts the patient first, then the one-line answer, then the open tests', () => {
    const html = render(createExamplePatient('after-surgery', today))
    const order = ['Breast cancer', 'Example A', '2 tests missing.', 'Recurrence score', 'Done'].map((text) => html.indexOf(text))
    expect(order.every((position) => position >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it.each(EXAMPLE_PATIENTS.map((example) => [example.id]))('shows no internal codes for %s', (id) => {
    const text = words(render(createExamplePatient(id, today)))
    expect(text).not.toMatch(/\b(D[1-7]|R-0|G-\d|E1-\d|S\d{1,2}|(ROW|LUNG|CLM)-[A-Z]+|TIER|[A-Z]+_[A-Z_]+)\b/)
  })

  it('compares recurrence tests without hiding the disagreement', () => {
    const text = words(render(createExamplePatient('after-surgery', today)))
    expect(text).toContain('ASCO 2022')
    expect(text).toContain('NICE 2024')
    expect(text).toContain('The guidelines disagree.')
  })

  it('links every source', () => {
    const html = render(createExamplePatient('on-first-treatment', today))
    expect(html).toContain('href="https://www.fda.gov/drugs/cancer-approvals/')
  })

  it('a lung result carries the lung label, its stage and the named genes', () => {
    const early = words(render(createExamplePatient('lung-before-surgery', today)))
    expect(early).toContain('Lung cancer')
    expect(early).toContain('Stage: II')
    expect(early).not.toContain('Breast cancer')
    expect(words(render(createExamplePatient('lung-two-genes', today)))).toContain('HER2 (ERBB2) and NRG1')
    expect(words(render(createExamplePatient('lung-egfr-progressed', today)))).toContain('Gene change: EGFR')
  })

  it('an empty record says what is needed, never that nothing is missing', () => {
    const text = words(render(createPatient()))
    expect(text).toContain('Nothing can be checked yet')
    expect(text).not.toContain('Nothing missing')
  })
})
