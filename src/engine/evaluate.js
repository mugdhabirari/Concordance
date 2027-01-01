// The single entry point the UI calls.
//
//   evaluateSession(patient, { today }) -> {
//     cancer, patient_summary, situation, cancer_type, blocked_by, not_covered,
//     findings[], counts, headline, fully_evaluated, kb_version, evaluated_at
//   }
//
// Pure: the same patient, table and evaluation date always give the same answer. No I/O,
// no network, no model call.

import { CANCERS, getCancer } from '../cancers/index.js'
import { EVIDENCE_SOURCES } from '../data/evidence.js'
import { KB_VERSION, provenanceForRule } from '../data/kb.js'
import { normalizePatient } from '../data/patientModel.js'
import { isUnknown } from '../data/unknown.js'
import { checkTests, VERDICT } from './checker.js'

const V = VERDICT
const SOURCE_BY_ID = new Map(EVIDENCE_SOURCES.map((source) => [source.source_id, source]))

// What the oncologist should see first.
export const VERDICT_ORDER = [
  V.MISSING, V.REPEAT, V.CANT_TELL, V.WAITING, V.DONE, V.NOT_NEEDED, V.NOT_COVERED, V.NOT_YET_RECOMMENDED,
]

function withSources(finding, patient, cancer) {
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
    comparison: finding.detail && [V.MISSING, V.REPEAT].includes(finding.verdict)
      ? cancer.details[finding.detail](patient)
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

// Questions that come before any one cancer's tree.
function beforeTheTree(patient, cancer, cancers) {
  if (isUnknown(patient.cancer)) return { id: null, need: 'which cancer this is', notCovered: null }
  if (!cancer) {
    const covered = cancers.map((item) => item.label.toLowerCase()).join(' and ')
    return { id: null, need: null, notCovered: `This cancer is not covered. Concordance checks ${covered} so far.` }
  }
  if (isUnknown(patient.diagnosis_confirmed)) return { id: null, need: 'whether the diagnosis is confirmed', notCovered: null }
  if (patient.diagnosis_confirmed !== true) {
    return { id: null, need: null, notCovered: 'Tests are judged only once the diagnosis is confirmed.' }
  }
  return null
}

const NO_TYPE = { id: null, label: null, need: null }

export function evaluateSession(rawPatient, { today = new Date(), cancers = CANCERS, table, notYet } = {}) {
  const patient = normalizePatient(rawPatient)
  const date = today instanceof Date ? today : new Date(today)
  const cancer = getCancer(patient.cancer, cancers)
  const type = cancer ? cancer.cancerType(patient) : NO_TYPE
  const situation = beforeTheTree(patient, cancer, cancers) || cancer.findSituation(patient, type)

  const findings = situation.id
    ? checkTests(
      patient,
      { situation: situation.id, type, today: date },
      { table: table || cancer.table, notYet: notYet || cancer.notYet },
    )
      .map((finding) => withSources(finding, patient, cancer))
      .sort((a, b) => VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict))
    : []
  const counts = Object.fromEntries(VERDICT_ORDER.map((verdict) => [
    verdict, findings.filter((finding) => finding.verdict === verdict).length,
  ]))

  return {
    cancer: cancer ? { id: cancer.id, label: cancer.label } : { id: null, label: null },
    patient_summary: {
      patient_name: patient.patient_name || null,
      mrn: patient.mrn || null,
      age: patient.age,
      facts: (cancer?.headerFacts || [])
        .filter((fact) => !fact.when || fact.when(patient))
        .map(({ key, prefix, asWritten }) => ({ key, prefix: prefix || null, as_written: Boolean(asWritten), value: patient[key] })),
    },
    situation: { id: situation.id, label: cancer?.situationLabel[situation.id] || null },
    cancer_type: { id: type.id, label: type.label, need: type.need },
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
