// The checker: runs the same four checks, in the same order, on every row the tree picked.
//
//   1. Does the test apply to this patient?
//   2. Could the result still change a decision?
//   3. Is there a result?
//   4. Can that result still be relied on?
//
// The first check that fails gives the answer. This file names no test and holds no
// medicine: that is all in src/cancers/<cancer>/.

import { TRI_UNKNOWN } from './triLogic.js'
import { resultFor } from './history.js'

export const VERDICT = Object.freeze({
  MISSING: 'MISSING',
  REPEAT: 'REPEAT',
  CANT_TELL: 'CANT_TELL',
  WAITING: 'WAITING',
  DONE: 'DONE',
  NOT_NEEDED: 'NOT_NEEDED',
  NOT_COVERED: 'NOT_COVERED',
  NOT_YET_RECOMMENDED: 'NOT_YET_RECOMMENDED',
})

const V = VERDICT
const DONE_TEXT = { mutation_found: 'Result on file: mutation found.', no_mutation: 'Result on file: no mutation found.' }

const needed = (need) => `Needed: ${need}.`

// An answer to check 2 that ends the matter, or null when the decision is still open.
function closed(open) {
  if (open?.ok === false) return [V.NOT_NEEDED, open.why]
  if (open?.ok === TRI_UNKNOWN) return [V.CANT_TELL, needed(open.need)]
  return null
}

function judge(row, patient, context) {
  const { type } = context

  // 1. Does it apply?
  if (row.types !== 'any') {
    if (type.id === null) return [V.CANT_TELL, needed(type.need)]
    if (!row.types.includes(type.id)) return null
  }
  const outside = row.notCovered?.(patient)
  if (outside) return [V.NOT_COVERED, outside]
  const applies = row.who?.(patient, context)
  if (applies?.ok === false) return [V.NOT_NEEDED, applies.why]
  if (applies?.ok === TRI_UNKNOWN) return [V.CANT_TELL, needed(applies.need)]

  const result = resultFor(row, patient)

  // 2. Could it still change a decision? Nothing to ask once it is ordered or on file.
  const settled = closed(row.open?.(patient, context))
  if (settled && !['ordered', 'on_file'].includes(result.status)) return settled

  // 3. Is there a result?
  if (result.status === TRI_UNKNOWN) return [V.CANT_TELL, needed(result.need)]
  if (result.status === 'ordered') return [V.WAITING, 'Ordered. No result yet.']
  if (result.status === 'failed') return [V.REPEAT, 'The sample failed, so there is no result to use.']
  if (result.status === 'not_done') {
    const older = row.olderResult?.(patient, context)
    return older ? [V.REPEAT, older] : [V.MISSING, 'No result on file.']
  }

  // 4. Can it still be relied on?
  const counts = row.stillCounts?.(result, patient, context)
  // A result that falls short is only worth redoing if it could still change a decision.
  if (counts && counts.ok !== true && settled) return settled
  if (counts?.ok === false) return [V.REPEAT, counts.why]
  if (counts?.ok === TRI_UNKNOWN) return [V.CANT_TELL, needed(counts.need)]
  return [V.DONE, counts?.note || DONE_TEXT[result.value] || 'Result on file.']
}

export function checkTests(patient, context, { table, notYet }) {
  const findings = []
  for (const row of table) {
    if (!row.when.includes(context.situation)) continue
    const answer = judge(row, patient, context)
    if (!answer) continue
    const [verdict, reason] = answer
    findings.push({
      row_id: row.id,
      test: row.test,
      note: row.note || null,
      verdict,
      reason,
      decides: row.decides,
      sample: row.sample,
      detail: row.detail || null,
    })
  }
  for (const row of notYet) {
    if (!row.when.includes(context.situation)) continue
    findings.push({
      row_id: row.id, test: row.test, note: null, verdict: V.NOT_YET_RECOMMENDED, reason: row.why, decides: null, sample: null, detail: null,
    })
  }
  return findings
}
