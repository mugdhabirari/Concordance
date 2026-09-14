import { isTestActive, isTestResultAvailable } from '../data/clinicalHistory.js'

export const WORKUP_STATUS = Object.freeze({
  CONSIDER_ORDERING: 'CONSIDER_ORDERING',
  POTENTIAL_GAP_VERIFY: 'POTENTIAL_GAP_VERIFY',
  ALREADY_COMPLETE: 'ALREADY_COMPLETE',
  PENDING: 'PENDING',
  NEEDS_MORE_INFORMATION: 'NEEDS_MORE_INFORMATION',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  MAY_NEED_REASSESSMENT: 'MAY_NEED_REASSESSMENT',
})

function explicitlyLinkedTests(decision, patient) {
  if (!Array.isArray(patient?.molecular_tests)) return []
  return patient.molecular_tests.filter((test) => (
    Array.isArray(test?.decision_ids) && test.decision_ids.includes(decision.decision_id)
  ))
}

export function classifyWorkupDecision(decision, patient = {}) {
  const linkedTests = explicitlyLinkedTests(decision, patient)

  if (linkedTests.some(isTestActive)) return WORKUP_STATUS.PENDING
  if (linkedTests.some(isTestResultAvailable)) return WORKUP_STATUS.ALREADY_COMPLETE

  if (decision.decision_id === 'D3' && decision.decision_status === 'POTENTIALLY_PENDING') {
    return WORKUP_STATUS.MAY_NEED_REASSESSMENT
  }

  if (decision.decision_status === 'PENDING' && decision.omission_flag) {
    return WORKUP_STATUS.CONSIDER_ORDERING
  }
  if (decision.decision_status === 'POTENTIALLY_PENDING') {
    return WORKUP_STATUS.POTENTIAL_GAP_VERIFY
  }
  if (decision.decision_status === 'RESOLVED') {
    return WORKUP_STATUS.ALREADY_COMPLETE
  }
  if (['NEEDS_INFORMATION', 'INDETERMINATE'].includes(decision.decision_status)) {
    return WORKUP_STATUS.NEEDS_MORE_INFORMATION
  }
  return WORKUP_STATUS.NOT_APPLICABLE
}
