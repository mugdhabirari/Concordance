import { describe, it, expect } from 'vitest'
import { createPatient } from '../data/patientModel.js'
import {
  requireFields,
  diagnosisPrerequisite,
  tissueConflict,
  combinedTurnaround,
  guidelinesDisagree,
  isCompanyClaim,
  CLAIM_TYPE,
  timingFeasibility,
  esr1ReopensOnProgression,
  ngsStalenessAdvisory,
  isAdditiveOnly,
} from './globalRules.js'
import { STATUS, TIMING_FLAG } from './status.js'

describe('G-1 — no inference on missing data', () => {
  it('returns NEEDS_INFORMATION naming the first missing field', () => {
    const p = createPatient() // all unknown
    const r = requireFields(p, ['age', 'menopausal_status'], { decision: 'D1', ruleId: 'R-0' })
    expect(r.ok).toBe(false)
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
    expect(r.field).toBe('age')
    expect(r.missing).toEqual(['age', 'menopausal_status'])
    expect(r.message).toContain('age required')
  })
  it('passes when all required fields are present', () => {
    const p = createPatient({ age: 60, menopausal_status: 'post' })
    expect(requireFields(p, ['age', 'menopausal_status']).ok).toBe(true)
  })
})

describe('G-2 — diagnosis prerequisite', () => {
  it('NEEDS_INFORMATION when diagnosis_confirmed unknown', () => {
    const r = diagnosisPrerequisite(createPatient(), 'D1')
    expect(r.status).toBe(STATUS.NEEDS_INFORMATION)
  })
  it('NOT_APPLICABLE when diagnosis not confirmed', () => {
    const r = diagnosisPrerequisite(createPatient({ diagnosis_confirmed: false }), 'D1')
    expect(r.status).toBe(STATUS.NOT_APPLICABLE)
  })
  it('ok when diagnosis confirmed', () => {
    expect(diagnosisPrerequisite(createPatient({ diagnosis_confirmed: true }), 'D1').ok).toBe(true)
  })
})

describe('G-3 — tissue stewardship', () => {
  it('no conflict when tissue adequate', () => {
    const p = createPatient({ tissue_adequacy: 'adequate' })
    expect(tissueConflict(p, ['D3', 'D6'])).toBeNull()
  })
  it('no conflict when only one tissue decision', () => {
    const p = createPatient({ tissue_adequacy: 'limited' })
    expect(tissueConflict(p, ['D3'])).toBeNull()
  })
  it('conflict when scarce tissue and >1 tissue decision', () => {
    const p = createPatient({ tissue_adequacy: 'exhausted' })
    const c = tissueConflict(p, ['D3', 'D6'])
    expect(c).not.toBeNull()
    expect(c.competing_decisions).toEqual(['D3', 'D6'])
  })
})

describe('G-4 — batch, do not serialize', () => {
  it('combined turnaround is the MAX (parallel), never the sum', () => {
    expect(combinedTurnaround([14, 6, 10])).toBe(14)
  })
  it('ignores unknown turnarounds, returns null when none known', () => {
    expect(combinedTurnaround([null, undefined])).toBeNull()
  })
})

describe('G-5 — guideline disagreement displayed, never resolved', () => {
  it('detects disagreement without merging', () => {
    expect(guidelinesDisagree('recommended', 'not_recommended')).toBe(true)
  })
  it('agreement when equal', () => {
    expect(guidelinesDisagree('recommended', 'recommended')).toBe(false)
  })
  it('does not flag disagreement when one side unknown', () => {
    expect(guidelinesDisagree('recommended', 'unknown')).toBe(false)
  })
})

describe('G-6 — claim provenance', () => {
  it('identifies company claims distinctly', () => {
    expect(isCompanyClaim(CLAIM_TYPE.COMPANY)).toBe(true)
    expect(isCompanyClaim(CLAIM_TYPE.GUIDELINE)).toBe(false)
  })
})

describe('G-7 — timing feasibility', () => {
  const today = new Date('2026-07-24')
  it('no flag when target date unknown', () => {
    const r = timingFeasibility(14, createPatient(), today)
    expect(r.flag).toBe(TIMING_FLAG.OK)
  })
  it('flags when result arrives after target', () => {
    const p = createPatient({ treatment_start_target_date: '2026-07-30' })
    const r = timingFeasibility(14, p, today)
    expect(r.flag).toBe(TIMING_FLAG.LATE)
    expect(r.arrival_date).toBe('2026-08-07')
  })
  it('no flag when result arrives in time', () => {
    const p = createPatient({ treatment_start_target_date: '2026-08-30' })
    const r = timingFeasibility(14, p, today)
    expect(r.flag).toBe(TIMING_FLAG.OK)
  })
  it('no flag when turnaround unknown (never fabricate)', () => {
    const p = createPatient({ treatment_start_target_date: '2026-07-25' })
    expect(timingFeasibility(null, p, today).flag).toBe(TIMING_FLAG.OK)
  })
})

describe('G-8 — re-test triggers', () => {
  it('ESR1 reopens on a new progression when not tested this progression', () => {
    const p = createPatient({ progressing_on_endocrine_therapy: true, esr1_tested_this_progression: false })
    expect(esr1ReopensOnProgression(p)).toBe(true)
  })
  it('does not reopen when tested this progression', () => {
    const p = createPatient({ progressing_on_endocrine_therapy: true, esr1_tested_this_progression: true })
    expect(esr1ReopensOnProgression(p)).toBe(false)
  })
  it('NGS staleness verdict is disabled (unsourced reference date)', () => {
    const p = createPatient({ somatic_ngs_date: '2024-01-01' })
    const a = ngsStalenessAdvisory(p)
    expect(a.disabled_verdict).toBe(true)
    expect(ngsStalenessAdvisory(createPatient())).toBeNull()
  })
})

describe('G-9 — additive posture', () => {
  it('accepts a pure test-order recommendation', () => {
    expect(isAdditiveOnly({ test_id: 'oncotype_dx', role: 'informs D1' })).toBe(true)
  })
  it('rejects a treatment directive', () => {
    expect(isAdditiveOnly({ treatment_directive: 'give chemo' })).toBe(false)
    expect(isAdditiveOnly({ do_not_order: 'mammaprint' })).toBe(false)
  })
})
