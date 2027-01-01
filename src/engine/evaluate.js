// The single entry point the UI calls.
//
//   evaluateSession(patient, { today }) -> {
//     patient_summary, situation, cancer_type, blocked_by, not_covered,
//     findings[], counts, headline, fully_evaluated, kb_version, evaluated_at
//   }
//
// Pure: the same patient, table and evaluation date always give the same answer. No I/O,
// no network, no model call.

import { deriveSubtype, normalizePatient } from '../data/patientModel.js'
import { EVIDENCE_SOURCES } from '../data/evidence.js'
import { KB_VERSION, provenanceForRule } from '../data/kb.js'
import { checkTests, VERDICT } from './checker.js'
import { compareRecurrenceAssays } from './recurrenceAssays.js'
import { cancerType, findSituation, SITUATION_LABEL, TYPE_LABEL } from './situation.js'

const V = VERDICT
const SOURCE_BY_ID = new Map(EVIDENCE_SOURCES.map((source) => [source.source_id, source]))

// What the oncologist should see first.
export const VERDICT_ORDER = [
  V.MISSING, V.REPEAT, V.CANT_TELL, V.WAITING, V.DONE, V.NOT_NEEDED, V.NOT_COVERED, V.NOT_YET_RECOMMENDED,
]

function withSources(finding, patient) {
  const provenance = provenanceForRule(finding.row_id)
  return {
    ...finding,
    provenance,
    sources: provenance.source_ids.map((id) => SOURCE_BY_ID.get(id)).filter(Boolean).map((source) => ({
      source_id: source.source_id,
      organization: source.organization,
      title: source.title,
      url: source.url,
    })),
    comparison: finding.detail === 'RECURRENCE_ASSAYS' && [V.MISSING, V.REPEAT].includes(finding.verdict)
      ? compareRecurrenceAssays(patient)
      : null,
  }
}

const tests = (n) => `${n} ${n === 1 ? 'test' : 'tests'}`

// Never reads as "all clear" while anything could not be judged.
export function headlineFor(situation, counts) {
  if (situation.notCovered) return situation.notCovered
  if (situation.need) return `Nothing can be checked yet. Needed: ${situation.need}.`

  const open = []
  if (counts.MISSING) open.push(`${tests(counts.MISSING)} missing`)
  if (counts.REPEAT) open.push(`${open.length ? counts.REPEAT : tests(counts.REPEAT)} to repeat or finish`)
  const unclear = counts.CANT_TELL + counts.NOT_COVERED
  if (open.length) return `${open.join(', ')}.${unclear ? ` ${tests(unclear)} could not be judged yet.` : ''}`
  if (unclear) return `No gap found so far, but ${tests(unclear)} could not be judged yet.`
  if (counts.WAITING) return `Nothing missing. Waiting for ${counts.WAITING} ${counts.WAITING === 1 ? 'result' : 'results'}.`
  return 'Nothing missing among the tests Concordance checks.'
}

export function evaluateSession(rawPatient, { today = new Date(), table, notYet } = {}) {
  const patient = normalizePatient(rawPatient)
  const date = today instanceof Date ? today : new Date(today)
  const type = cancerType(patient)
  const situation = findSituation(patient, type)

  const findings = situation.id
    ? checkTests(patient, { situation: situation.id, type, today: date }, { table, notYet })
      .map((finding) => withSources(finding, patient))
      .sort((a, b) => VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict))
    : []
  const counts = Object.fromEntries(VERDICT_ORDER.map((verdict) => [
    verdict, findings.filter((finding) => finding.verdict === verdict).length,
  ]))

  return {
    patient_summary: {
      patient_name: patient.patient_name || null,
      mrn: patient.mrn || null,
      age: patient.age,
      menopausal_status: patient.menopausal_status,
      node_status: patient.node_status,
      receptors: { er: patient.er_status, pr: patient.pr_status, her2: type.her2 },
      subtype: deriveSubtype(patient),
    },
    situation: { id: situation.id, label: SITUATION_LABEL[situation.id] || null },
    cancer_type: { id: type.id, label: TYPE_LABEL[type.id] || null, need: type.need },
    blocked_by: situation.need,
    not_covered: situation.notCovered,
    findings,
    counts,
    headline: headlineFor(situation, counts),
    fully_evaluated: Boolean(situation.id) && counts.CANT_TELL === 0 && counts.NOT_COVERED === 0,
    kb_version: KB_VERSION,
    evaluated_at: date.toISOString(),
  }
}
