import { describe, expect, it } from 'vitest'
import { createPatient, FIELD_BY_KEY, isUnknown, UNKNOWN } from '../../data/patientModel.js'
import { visibleFieldKeys } from '../../data/intakeVisibility.js'
import { evaluateSession } from '../../engine/evaluate.js'

// Thousands of made-up records, then each answer blanked in turn. A gap in the record must
// never look like good news.

const today = new Date('2026-12-31T12:00:00Z')
let seed = 21
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
const pick = (values) => values[Math.floor(random() * values.length)]
const dates = ['2025-02-01', '2026-08-01', '2026-10-15', '2026-12-10']

const FIELDS = [
  'menopausal_status', 'family_history_breast_ovarian', 'ancestry_high_risk_founder', 'personal_history_prior_breast_ca',
  'invasive', 'er_status', 'pr_status', 'node_status', 'setting', 'surgery_done', 'completed_5yr_endocrine',
  'metastatic_treatment_status', 'chemotherapy_decision', 'on_ai_and_cdk46', 'relapsed_on_endocrine', 'prior_endocrine_agent',
  'test_receptors_new_tumour', 'test_her2_low', 'test_brca', 'test_recurrence', 'test_bci', 'test_pdl1', 'test_esr1', 'test_pi3k',
  'pi3k_sample', 'test_panel', 'first_treatment_start_date', 'esr1_test_date', 'latest_progression_date',
]
const valueFor = (key) => {
  const field = FIELD_BY_KEY[key]
  if (field.type === 'boolean') return random() < 0.5
  if (field.type === 'date') return pick(dates)
  return pick(field.options)
}
function randomRecord() {
  const record = Object.fromEntries(FIELDS.map((key) => [key, valueFor(key)]))
  const her2 = random() < 0.5
    ? { her2_status: pick(['positive', 'negative', 'low', 'ultralow']) }
    : { her2_ihc_score: pick(['0', '1+', '2+', '3+']), her2_ish_result: pick(['not_amplified', 'not_done']) }
  if (her2.her2_ihc_score === '3+') her2.her2_ish_result = 'not_done'
  // Hormone therapy is not given for hormone-negative cancer, so no record can claim 5 years of it.
  if (record.er_status === 'negative' && record.pr_status === 'negative') record.completed_5yr_endocrine = false
  return { cancer: 'breast', diagnosis_confirmed: true, age: pick([34, 50, 51, 65, 66, 80]), ...record, ...her2 }
}
const check = (record) => evaluateSession(createPatient(record), { today })
const RECORDS = Array.from({ length: 1500 }, randomRecord)

describe('a blank field', () => {
  it('never makes an open test disappear or look settled', () => {
    const lost = []
    for (const record of RECORDS) {
      const open = check(record).findings.filter((f) => ['MISSING', 'REPEAT'].includes(f.verdict))
      if (open.length === 0) continue
      for (const key of Object.keys(record)) {
        const session = check({ ...record, [key]: UNKNOWN })
        if (session.blocked_by) continue
        for (const finding of open) {
          const now = session.findings.find((f) => f.row_id === finding.row_id)
          if (!now || ['DONE', 'NOT_NEEDED'].includes(now.verdict)) lost.push(`${key} hides ${finding.row_id}`)
        }
      }
    }
    expect([...new Set(lost)]).toEqual([])
  }, 60000)

  it('never gives an all-clear headline while something could not be judged', () => {
    for (const record of RECORDS) {
      for (const key of Object.keys(record)) {
        const session = check({ ...record, [key]: UNKNOWN })
        if (!session.fully_evaluated) expect(session.headline).not.toMatch(/^Nothing missing/)
      }
    }
  }, 60000)
})

describe('the form and the checker agree', () => {
  it('whatever the checker still needs, the form is asking for', () => {
    for (const record of RECORDS) {
      const key = pick(Object.keys(record))
      const patient = createPatient({ ...record, [key]: UNKNOWN })
      const session = evaluateSession(patient, { today })
      if (session.blocked_by || session.counts.CANT_TELL > 0) {
        const blanks = [...visibleFieldKeys(patient)].filter((k) => !FIELD_BY_KEY[k].displayOnly && isUnknown(patient[k]))
        expect(blanks, `${key} blank: ${session.blocked_by || session.findings.find((f) => f.verdict === 'CANT_TELL').reason}`).not.toEqual([])
      }
    }
  })

  it('a question the form is not showing never changes the answer', () => {
    for (const record of RECORDS) {
      const visible = visibleFieldKeys(createPatient(record))
      const before = check(record)
      for (const key of FIELDS.filter((k) => !visible.has(k))) {
        const after = check({ ...record, [key]: valueFor(key) })
        expect(after.findings, `hidden ${key}`).toEqual(before.findings)
      }
    }
  }, 60000)
})
