import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { createPatient, FIELD_CATALOG } from '../data/patientModel.js'
import { visibleFieldKeys } from '../data/intakeVisibility.js'
import { evaluateSession } from '../engine/evaluate.js'
import { CANCERS } from './index.js'

// Cancers are kept apart. These tests run over every cancer listed in index.js, plus a made-up
// one, so a new cancer is checked the day it is added.

const today = new Date('2026-12-31T12:00:00Z')
const MADE_UP = {
  id: 'made_up', label: 'Made-up cancer', fields: [], examples: [], details: {}, headerFacts: [],
  visibleFields: () => ['made_up_test'],
  cancerType: () => ({ id: null, label: null, need: null }),
  findSituation: () => ({ id: 'ONLY_STEP', need: null, notCovered: null }),
  situationLabel: { ONLY_STEP: 'Only step' },
  table: [{ id: 'ROW-MADE-UP', test: 'Made-up test', when: ['ONLY_STEP'], types: 'any', field: 'made_up_test', sample: 'Blood', decides: 'nothing real' }],
  notYet: [],
}
const ALL = [...CANCERS, MADE_UP]
const check = (fields) => evaluateSession(createPatient(fields), { today, cancers: ALL })

describe('cancers stay apart', () => {
  it('no question belongs to two cancers', () => {
    const keys = FIELD_CATALOG.map((field) => field.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('no row id is used twice', () => {
    const ids = ALL.flatMap((cancer) => [...cancer.table, ...cancer.notYet].map((row) => row.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(CANCERS.map((cancer) => [cancer.id, cancer]))('%s: every question and row stays inside its own cancer', (id, cancer) => {
    const own = new Set([...cancer.table, ...cancer.notYet].map((row) => row.id))
    const foreign = new Set(CANCERS.filter((other) => other.id !== id).flatMap((other) => other.fields.map((field) => field.key)))
    for (const example of cancer.examples) {
      const patient = createPatient({ cancer: id, ...example.build(today) })
      const session = check(patient)
      expect(session.cancer.label).toBe(cancer.label)
      expect(session.findings.length).toBeGreaterThan(0)
      for (const finding of session.findings) expect(own.has(finding.row_id)).toBe(true)
      for (const key of visibleFieldKeys(patient)) expect(foreign.has(key)).toBe(false)
    }
  })

  it('the same record under another cancer uses only that cancer’s table', () => {
    for (const cancer of CANCERS) {
      for (const example of cancer.examples) {
        const session = check({ ...example.build(today), cancer: 'made_up', made_up_test: 'not_done' })
        expect(session.findings.map((finding) => finding.row_id)).toEqual(['ROW-MADE-UP'])
      }
    }
  })

  it('an unanswered cancer is asked for, never guessed from the other answers', () => {
    const session = check({ diagnosis_confirmed: true, er_status: 'positive', setting: 'metastatic' })
    expect(session.findings).toEqual([])
    expect(session.blocked_by).toBe('which cancer this is')
    expect(session.headline).not.toMatch(/^Nothing missing/)
  })

  it('a cancer without a table gets no answer and says so', () => {
    const session = check({ cancer: 'another', diagnosis_confirmed: true })
    expect(session.findings).toEqual([])
    expect(session.not_covered).toContain('breast cancer')
    expect(session.headline).not.toMatch(/^Nothing missing/)
  })

  it('the shared engine names no cancer, gene or test', () => {
    const dir = new URL('../engine/', import.meta.url)
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.js') && !name.includes('.test.'))) {
      expect(readFileSync(new URL(file, dir), 'utf8'), file)
        .not.toMatch(/\b(breast|lung|esr1|her2|brca|pdl1|pi3k|egfr|alk|kras|receptor)/i)
    }
  })
})
