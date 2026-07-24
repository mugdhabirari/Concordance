import { describe, it, expect } from 'vitest'
import { createPatient } from '../data/patientModel.js'
import { DECISIONS } from './decisions/index.js'
import { evaluateDecision } from './evaluateDecision.js'
import {
  consolidateOrderSet,
  tissueConflictReport,
  timingSummary,
  completenessVerdict,
} from './crossDecision.js'
import { STATUS, SPECIMEN } from './status.js'

// Metastatic HR+/HER2− patient, progressing, refractory, untested across the
// board, with LIMITED tissue — triggers D2, D3, D4, D5, D7 simultaneously.
function multiPending() {
  return createPatient({
    diagnosis_confirmed: true,
    setting: 'metastatic',
    er_status: 'positive',
    pr_status: 'positive',
    her2_status: 'negative',
    her2_reassessed_for_low: false,
    germline_testing_done: 'none',
    somatic_ngs_done: 'none',
    progressing_on_endocrine_therapy: true,
    esr1_tested_this_progression: false,
    current_line_of_therapy: 3,
    tissue_adequacy: 'limited',
  })
}

function evaluateAll(patient, today = new Date('2026-07-24')) {
  return DECISIONS.map((mod) => evaluateDecision(mod, patient, today))
}

describe('T5 — cross-decision resolution', () => {
  it('the multi-pending patient triggers D2, D3, D4, D5, D7 as PENDING', () => {
    const evals = evaluateAll(multiPending())
    const pending = evals.filter((d) => d.status === STATUS.PENDING).map((d) => d.decision_id)
    expect(pending.sort()).toEqual(['D2', 'D3', 'D4', 'D5', 'D7'])
  })

  it('produces ONE consolidated order set — D4 and D7 collapse into a single TISSUE_NGS panel', () => {
    const evals = evaluateAll(multiPending())
    const orderSet = consolidateOrderSet(evals)
    // 5 pending decisions but D4+D7 share TISSUE_NGS -> fewer order-set entries.
    expect(orderSet.length).toBeLessThan(5)
    const ngs = orderSet.find((o) => o.specimen_bucket === SPECIMEN.TISSUE_NGS)
    expect(ngs.decisions.sort()).toEqual(['D4', 'D7'])
    // Each pending decision appears in exactly one bucket (no independent dupes).
    const allIds = orderSet.flatMap((o) => o.decisions)
    expect(new Set(allIds).size).toBe(allIds.length)
  })

  it('detects a tissue conflict and proposes the ctDNA-eligible subset', () => {
    const evals = evaluateAll(multiPending())
    const conflict = tissueConflictReport(evals, multiPending())
    expect(conflict).not.toBeNull()
    expect(conflict.competing_decisions.sort()).toEqual(['D3', 'D4', 'D7'])
    expect(conflict.ctdna_eligible_subset).toContain('D4')
    expect(conflict.tissue_required).toContain('D3') // IHC-only, never ctDNA
  })

  it('no tissue conflict when tissue is adequate', () => {
    const p = multiPending()
    p.tissue_adequacy = 'adequate'
    expect(tissueConflictReport(evaluateAll(p), p)).toBeNull()
  })

  it('completeness verdict counts pending / unordered / timing / tissue', () => {
    const p = multiPending()
    const evals = evaluateAll(p)
    const { timing_risks } = timingSummary(evals, p)
    const conflict = tissueConflictReport(evals, p)
    const verdict = completenessVerdict(evals, conflict, timing_risks)
    expect(verdict.n_pending).toBe(5)
    expect(verdict.m_unordered).toBe(5) // all pending are omissions (nothing ordered)
    expect(verdict.j_tissue_conflicts).toBe(1)
    expect(verdict.headline).toContain('5 decisions pending')
  })
})
