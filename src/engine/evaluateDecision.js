// Per-decision evaluator. D1 follows the full supported pipeline; Tier-2 decisions stop
// after a provisional trigger and never emit assay recommendations.

import { diagnosisPrerequisite } from './globalRules.js'
import { STATUS, IMPLEMENTATION_STATUS, TIER, URGENCY } from './status.js'
import { recurrenceAssaysKb, provenanceForRule } from '../data/kb.js'
import { isUnknown, normalizePatient } from '../data/patientModel.js'
import { d5StructuredHistoryIndeterminate } from './d5History.js'

function testRuleId(prefix, testId) {
  return `D1-${prefix}-${testId.toUpperCase().replaceAll('_', '-')}`
}

function checklistWithProvenance(checklist = []) {
  return checklist.map((item) => ({
    ...item,
    ...provenanceForRule(item.rule_id),
  }))
}

function ruleOutput(value) {
  if (!value?.rule_id) return value
  return { ...value, provenance: provenanceForRule(value.rule_id) }
}

function utilityOutput(utility) {
  const provenance = provenanceForRule(utility.rule_id)
  return {
    ...utility,
    checklist: (utility.checklist || []).map((item) => ({
      ...item,
      provenance,
    })),
    provenance,
  }
}

function d1SpecimenRequired(testId) {
  const rec = recurrenceAssaysKb.tests.find((t) => t.id === testId)
  return rec?.method?.specimen || 'tumor tissue'
}

function buildD1Tests(mod, patient, today) {
  const elig = mod.eligibility(patient)
  const fits = mod.fit(patient)
  const claims = mod.claims()
  const timings = mod.timing(patient, today)
  const byId = (arr, id) => arr.find((x) => x.test_id === id)
  return mod.meta.informing_test_ids.map((id) => {
    const e = byId(elig, id)
    const f = byId(fits, id)
    const c = byId(claims, id)
    const t = byId(timings, id)
    return {
      test_id: id,
      role: 'informs D1 (recurrence-risk score)',
      eligibility: e.eligibility,
      failed_gate: e.failed_gate,
      eligibility_reason: e.reason,
      gate_checklist: checklistWithProvenance(e.gate_checklist),
      asco_fit: f.asco_fit,
      nice_fit: f.nice_fit,
      guidelines_disagree: f.guidelines_disagree,
      claim: {
        company_claim: c.company_claim,
        neutral_view: c.neutral_view,
        has_company_predictive_gap: c.has_company_predictive_gap,
        source: c.source,
        provenance: provenanceForRule(testRuleId('CLAIM', id)),
      },
      specimen_required: d1SpecimenRequired(id),
      specimen_provenance: provenanceForRule(testRuleId('SPECIMEN', id)),
      turnaround_days: t.turnaround_days,
      turnaround_kb_value: t.turnaround_kb_value,
      timing_flag: t.timing_flag,
      timing_reason: t.timing_reason,
      timing_provenance: provenanceForRule(testRuleId('TIMING', id)),
      guideline_provenance: {
        asco: provenanceForRule('D1-ASCO-FIT'),
        nice: provenanceForRule('D1-NICE-FIT'),
      },
      kb_source_ids: [...(mod.meta.kb_source_ids || []), ...(t.source ? [t.source] : [])],
    }
  })
}

function unavailableSection(reason) {
  return { status: IMPLEMENTATION_STATUS.NOT_IMPLEMENTED, reason }
}

function buildTier2Extras(mod, patient) {
  const extras = {
    note: mod.meta.tier2_note || null,
    specimen_bucket: mod.meta.specimen_bucket,
    specimen_constraint: mod.meta.specimen_constraint || mod.specimen_constraint || null,
    disabled_criteria: mod.meta.disabled_criteria || null,
    interchangeability_warning: mod.meta.interchangeability_warning || null,
    guidance: {
      eligibility: typeof mod.eligibility === 'function'
        ? mod.eligibility(patient)
        : unavailableSection('Eligibility guidance is not implemented for this Tier-2 decision.'),
      assay_selection: unavailableSection('Assay-selection guidance is not implemented for this Tier-2 decision.'),
      guideline_fit: typeof mod.fit === 'function'
        ? mod.fit(patient)
        : unavailableSection('Guideline-fit guidance is not implemented for this Tier-2 decision.'),
      timing: typeof mod.timing === 'function'
        ? mod.timing(patient)
        : unavailableSection('Turnaround modeling is not implemented for this Tier-2 decision.'),
    },
  }
  if (typeof mod.modality === 'function') extras.modality = ruleOutput(mod.modality(patient))
  if (typeof mod.perProgressionReset === 'function') extras.per_progression_reset = ruleOutput(mod.perProgressionReset(patient))
  if (typeof mod.consolidation === 'function') extras.consolidation = ruleOutput(mod.consolidation())
  if (typeof mod.surgeryUrgency === 'function') extras.surgery_urgency = ruleOutput(mod.surgeryUrgency(patient))
  return extras
}

function implementationFor(mod) {
  return mod.meta.tier === TIER.ONE
    ? IMPLEMENTATION_STATUS.IMPLEMENTED
    : IMPLEMENTATION_STATUS.PARTIALLY_IMPLEMENTED
}

// `status` remains as a compatibility alias while `decision_status` is canonical.
function result(mod, decisionStatus = STATUS.NOT_APPLICABLE, extra = {}) {
  return {
    decision_id: mod.meta.id,
    decision_question: mod.meta.question,
    decision_title: mod.meta.title,
    tier: mod.meta.tier,
    implementation_status: implementationFor(mod),
    specimen_bucket: mod.meta.specimen_bucket,
    decision_status: decisionStatus,
    status: decisionStatus,
    utility: null,
    trigger_trace: [],
    tests: [],
    tier2: null,
    omission_flag: false,
    potential_omission_flag: false,
    urgency: URGENCY.ROUTINE,
    missing_field: null,
    invalid_field: null,
    disabled_rules: null,
    kb_source_ids: mod.meta.kb_source_ids || [],
    provenance: provenanceForRule(mod.meta.rule_id),
    ...extra,
  }
}

export function evaluateDecision(mod, rawPatient, today = new Date()) {
  const patient = normalizePatient(rawPatient)

  const g2 = diagnosisPrerequisite(patient, mod.meta.id)
  if (!g2.ok) {
    return result(mod, g2.status, {
      missing_field: g2.status === STATUS.NEEDS_INFORMATION ? g2.field : null,
      g2_reason: g2.message,
      active_provenance: provenanceForRule('G-2'),
    })
  }

  // Only decisions whose own pathway is explicitly excluded may return OUTSIDE_SCOPE.
  if (mod.meta.outside_scope_settings?.includes(patient.setting)) {
    return result(mod, STATUS.OUTSIDE_SCOPE, {
      outside_scope_reason:
        `The ${patient.setting.replace('_', ' ')} / neoadjuvant D1 pathway is outside the current Concordance scope (spec §8 item 7).`,
    })
  }

  if (mod.meta.id === 'D5') {
    const historyBlocker = d5StructuredHistoryIndeterminate(patient)
    if (historyBlocker) {
      return result(mod, STATUS.INDETERMINATE, {
        invalid_field: historyBlocker.invalid_field,
      })
    }
  }

  const trig = mod.trigger(patient)
  const withTrace = { trigger_trace: trig.trigger_trace }
  if (trig.status !== STATUS.PENDING) {
    return result(mod, trig.status, {
      ...withTrace,
      missing_field: trig.status === STATUS.NEEDS_INFORMATION ? trig.missing_field : null,
    })
  }

  if (mod.meta.tier === TIER.TWO) {
    const tier2 = buildTier2Extras(mod, patient)
    const urgency = tier2.surgery_urgency?.urgency || URGENCY.ROUTINE
    return result(mod, STATUS.POTENTIALLY_PENDING, {
      ...withTrace,
      tier2,
      potential_omission_flag: true,
      urgency,
    })
  }

  const util = mod.utilityGate(patient)
  if (util.status === STATUS.NEEDS_INFORMATION) {
    return result(mod, STATUS.NEEDS_INFORMATION, {
      ...withTrace,
      utility: utilityOutput({ open: null, rule_id: util.rule_id, reason: util.reason, checklist: util.checklist }),
      missing_field: util.missing_field,
      disabled_rules: util.disabled_rules,
    })
  }
  if (util.status === STATUS.INDETERMINATE) {
    return result(mod, STATUS.INDETERMINATE, {
      ...withTrace,
      utility: utilityOutput({ open: null, rule_id: util.rule_id, reason: util.reason, checklist: util.checklist }),
      invalid_field: util.invalid_field || null,
      disabled_rules: util.disabled_rules,
    })
  }
  if (util.status === STATUS.CLOSED_BY_UTILITY) {
    return result(mod, STATUS.CLOSED_BY_UTILITY, {
      ...withTrace,
      utility: utilityOutput({ open: false, rule_id: util.rule_id, reason: util.reason, closed_by: util.closed_by, checklist: util.checklist }),
      disabled_rules: util.disabled_rules,
    })
  }

  const ordered = patient.recurrence_assay_ordered
  if (isUnknown(ordered)) {
    return result(mod, STATUS.NEEDS_INFORMATION, {
      ...withTrace,
      utility: utilityOutput({ open: true, rule_id: util.rule_id, reason: util.reason, checklist: util.checklist }),
      missing_field: 'recurrence_assay_ordered',
      order_status_known: false,
    })
  }

  const tests = buildD1Tests(mod, patient, today)
  const orderedReal = ordered !== 'none'
  const decisionStatus = orderedReal ? STATUS.RESOLVED : STATUS.PENDING

  return result(mod, decisionStatus, {
    ...withTrace,
    utility: utilityOutput({ open: true, rule_id: util.rule_id, reason: util.reason, checklist: util.checklist }),
    disabled_rules: util.disabled_rules,
    tests,
    resolved_by: orderedReal ? ordered : null,
    order_status_known: true,
    omission_flag: decisionStatus === STATUS.PENDING && mod.omission(patient),
  })
}
