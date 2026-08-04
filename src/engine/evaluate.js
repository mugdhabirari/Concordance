// Session evaluator — the single entry point the UI calls. Produces the exact
// session-level output contract of spec §6. Pure and deterministic: identical
// patient in → identical session out. No I/O, no network, no model call.
//
//   evaluateSession(patient, { today }) -> {
//     patient_summary, decisions[], order_set[],
//     tissue_conflicts[], timing_risks[], completeness_verdict,
//     kb_version, evaluated_at
//   }

import { deriveSubtype, normalizePatient } from '../data/patientModel.js'
import { KB_VERSION } from '../data/kb.js'
import { DECISIONS } from './decisions/index.js'
import { evaluateDecision } from './evaluateDecision.js'
import {
  consolidateOrderSet,
  tissueConflictReport,
  timingSummary,
  completenessVerdict,
} from './crossDecision.js'

// Decision sort for presentation (spec T8): omissions first, then HIGH urgency,
// then everything else; stable by registry order within a tier.
const STATUS_RANK = {
  PENDING: 0,
  POTENTIALLY_PENDING: 1,
  NEEDS_INFORMATION: 2,
  INDETERMINATE: 3,
  RESOLVED: 4,
  CLOSED_BY_UTILITY: 5,
  OUTSIDE_SCOPE: 6,
  NOT_APPLICABLE: 7,
}
function decisionSortKey(d, idx) {
  const omission = d.omission_flag ? 0 : d.potential_omission_flag ? 1 : 2
  const high = d.urgency === 'HIGH' ? 0 : 1
  return [omission, high, STATUS_RANK[d.decision_status] ?? 9, idx]
}

function buildPatientSummary(patient) {
  return {
    patient_name: patient.patient_name || null,
    mrn: patient.mrn || null,
    age: patient.age,
    sex: patient.sex,
    subtype: deriveSubtype(patient), // derived, never asked
    setting: patient.setting,
    menopausal_status: patient.menopausal_status,
    node_status: patient.node_status,
    receptors: { er: patient.er_status, pr: patient.pr_status, her2: patient.her2_status },
    treatment_naive: patient.treatment_naive,
    chemotherapy_feasibility: patient.chemotherapy_feasibility,
    ordering_physician: patient.ordering_physician || null,
    institution: patient.institution || null,
  }
}

export function evaluateSession(rawPatient, { today = new Date() } = {}) {
  const patient = normalizePatient(rawPatient)
  const evaluated = DECISIONS.map((mod) => evaluateDecision(mod, patient, today))

  const order_set = consolidateOrderSet(evaluated)
  const tissue_conflict = tissueConflictReport(evaluated, patient)
  const { lines: timing_lines, timing_risks } = timingSummary(evaluated, patient)
  const completeness_verdict = completenessVerdict(evaluated, tissue_conflict, timing_risks)

  const decisions = evaluated
    .map((d, idx) => ({ d, key: decisionSortKey(d, idx) }))
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) {
        if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i]
      }
      return 0
    })
    .map(({ d }) => d)

  return {
    patient_summary: buildPatientSummary(patient),
    decisions,
    order_set,
    tissue_conflicts: tissue_conflict ? [tissue_conflict] : [],
    timing_lines,
    timing_risks,
    completeness_verdict,
    kb_version: KB_VERSION,
    evaluated_at: (today instanceof Date ? today : new Date(today)).toISOString(),
  }
}
