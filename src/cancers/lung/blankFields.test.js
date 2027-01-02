import { describe, expect, it } from 'vitest'
import { createPatient } from '../../data/patientModel.js'
import { visibleFieldKeys } from '../../data/intakeVisibility.js'
import { isUnknown, UNKNOWN } from '../../data/unknown.js'
import { evaluateSession } from '../../engine/evaluate.js'
import { BREAST } from '../breast/index.js'
import { DRIVER_GENES, LUNG_FIELDS } from './fields.js'

// Made-up lung records, then each answer blanked in turn. A gap in the record must never look
// like good news.

const today = new Date('2027-01-01T12:00:00Z')
let seed = 99
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
const pick = (values) => values[Math.floor(random() * values.length)]
const REPORTS = [DRIVER_GENES, ['EGFR', 'ALK'], ['EGFR', 'ALK', 'RET'], ['EGFR'], DRIVER_GENES.slice(0, 6)]
const valueFor = (field) => {
  if (field.type === 'list') return pick(REPORTS)
  if (field.key === 'lung_gene_found') return random() < 0.6 ? 'none' : pick(DRIVER_GENES)
  return pick(field.options)
}
const randomRecord = () => Object.fromEntries([
  ['cancer', 'lung'], ['diagnosis_confirmed', true], ...LUNG_FIELDS.map((field) => [field.key, valueFor(field)]),
])
const check = (record) => evaluateSession(createPatient(record), { today })
const RECORDS = Array.from({ length: 1500 }, randomRecord)

describe('a blank lung field', () => {
  it('never makes an open test disappear or look settled', () => {
    const lost = new Set()
    for (const record of RECORDS) {
      const open = check(record).findings.filter((f) => ['MISSING', 'REPEAT'].includes(f.verdict))
      for (const key of Object.keys(record)) {
        const session = check({ ...record, [key]: UNKNOWN })
        if (!session.fully_evaluated) expect(session.headline).not.toMatch(/^Nothing missing/)
        if (session.blocked_by) continue
        for (const finding of open) {
          const now = session.findings.find((f) => f.row_id === finding.row_id)
          if (!now || ['DONE', 'NOT_NEEDED'].includes(now.verdict)) lost.add(`${key} hides ${finding.row_id}`)
        }
      }
    }
    expect([...lost]).toEqual([])
  }, 60000)
})

describe('the lung form and the checker agree', () => {
  it('whatever the checker still needs, the form is asking for', () => {
    for (const record of RECORDS) {
      const key = pick(Object.keys(record))
      const patient = createPatient({ ...record, [key]: UNKNOWN })
      const session = evaluateSession(patient, { today })
      if (!session.blocked_by && session.counts.CANT_TELL === 0) continue
      const blanks = [...visibleFieldKeys(patient)].filter((k) => !['patient_name', 'mrn', 'age'].includes(k) && isUnknown(patient[k]))
      expect(blanks, `${key} blank: ${session.blocked_by}`).not.toEqual([])
    }
  })

  it('a question the form is not showing never changes the answer', () => {
    for (const record of RECORDS) {
      const visible = visibleFieldKeys(createPatient(record))
      const before = check(record).findings
      for (const field of LUNG_FIELDS.filter((f) => !visible.has(f.key))) {
        expect(check({ ...record, [field.key]: valueFor(field) }).findings, `hidden ${field.key}`).toEqual(before)
      }
    }
  }, 60000)
})

it('breast answers left on a lung record, and the other way round, are never read', () => {
  const lung = RECORDS[3]
  for (const example of BREAST.examples) {
    const breast = example.build(today)
    expect(check({ ...breast, ...lung }).findings).toEqual(check(lung).findings)
    expect(check({ ...lung, ...breast, cancer: 'breast' }).findings).toEqual(check({ ...breast, cancer: 'breast' }).findings)
  }
})
