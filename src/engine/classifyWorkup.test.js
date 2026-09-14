import { describe, expect, it } from 'vitest'
import { classifyWorkupDecision, WORKUP_STATUS } from './classifyWorkup.js'

const decision = (overrides = {}) => ({
  decision_id: 'D5',
  decision_status: 'POTENTIALLY_PENDING',
  omission_flag: false,
  ...overrides,
})

const testRecord = (overrides = {}) => ({
  molecular_test_id: 'test-1',
  decision_ids: ['D5'],
  lifecycle_status: 'ORDERED',
  result_status: 'UNKNOWN',
  result_date: null,
  ...overrides,
})

describe('Layer 3 molecular-workup classification', () => {
  it('classifies an explicitly linked active order as pending', () => {
    const patient = { molecular_tests: [testRecord()] }
    expect(classifyWorkupDecision(decision(), patient)).toBe(WORKUP_STATUS.PENDING)
  })

  it('classifies an explicitly linked available result as already complete', () => {
    const patient = {
      molecular_tests: [testRecord({
        lifecycle_status: 'RESULTED',
        result_status: 'AVAILABLE',
        result_date: '2026-09-01',
      })],
    }
    expect(classifyWorkupDecision(decision(), patient)).toBe(WORKUP_STATUS.ALREADY_COMPLETE)
  })

  it('does not infer decision coverage from a test name alone', () => {
    const patient = {
      molecular_tests: [testRecord({ decision_ids: undefined, test_id: 'esr1' })],
    }
    expect(classifyWorkupDecision(decision(), patient)).toBe(WORKUP_STATUS.POTENTIAL_GAP_VERIFY)
  })

  it('maps the deterministic engine states into patient-facing workup states', () => {
    expect(classifyWorkupDecision(decision({
      decision_id: 'D1',
      decision_status: 'PENDING',
      omission_flag: true,
    }), {})).toBe(WORKUP_STATUS.CONSIDER_ORDERING)
    expect(classifyWorkupDecision(decision({
      decision_id: 'D3',
    }), {})).toBe(WORKUP_STATUS.MAY_NEED_REASSESSMENT)
    expect(classifyWorkupDecision(decision({
      decision_status: 'NEEDS_INFORMATION',
    }), {})).toBe(WORKUP_STATUS.NEEDS_MORE_INFORMATION)
    expect(classifyWorkupDecision(decision({
      decision_status: 'NOT_APPLICABLE',
    }), {})).toBe(WORKUP_STATUS.NOT_APPLICABLE)
  })
})
