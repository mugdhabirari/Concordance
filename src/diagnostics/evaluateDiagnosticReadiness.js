// Deterministic evaluation of documentation readiness for a newly diagnosed
// breast-cancer case. This is a review queue, not a diagnostic or treatment
// recommendation engine.

import {
  BIOMARKER_STATUS,
  DIAGNOSTIC_CHECK_STATUS,
  DIAGNOSTIC_UNKNOWN,
  HER2_ISH_RESULT,
  normalizeDiagnosticCase,
  isDiagnosticUnknown,
} from './diagnosticCase.js'
import {
  DIAGNOSTIC_PATHWAY_ID,
  DIAGNOSTIC_PATHWAY_VERSION,
  diagnosticProvenanceForRule,
} from './diagnosticEvidence.js'

const STATUS = DIAGNOSTIC_CHECK_STATUS
const BLOCKING_STATUSES = new Set([
  STATUS.NEEDS_INFORMATION,
  STATUS.CONFLICTING,
  STATUS.NOT_CONFIRMED,
  STATUS.OUT_OF_SCOPE,
])
const UNRESOLVED_BIOMARKER_STATUSES = new Set([
  DIAGNOSTIC_UNKNOWN,
  BIOMARKER_STATUS.INDETERMINATE,
  BIOMARKER_STATUS.NOT_PERFORMED,
  BIOMARKER_STATUS.PENDING,
])
const VALID_IHC_SCORES = new Set(['0', '1+', '2+', '3+'])
const VALID_METHODS = new Set(['IHC', 'ISH', 'IHC_AND_ISH'])
const COMPLETE_RECEPTOR_STATUSES = new Set([
  BIOMARKER_STATUS.POSITIVE,
  BIOMARKER_STATUS.NEGATIVE,
  BIOMARKER_STATUS.LOW_POSITIVE,
])
const HER2_RESOLVED_STATUSES = new Set([
  BIOMARKER_STATUS.POSITIVE,
  BIOMARKER_STATUS.NEGATIVE,
])

function unique(values) {
  return [...new Set(values.filter(Boolean))]
}

function fact(path, label, value, state = 'OBSERVED') {
  return { path, label, value, state }
}

function addMissing(missing, path) {
  if (!missing.includes(path)) missing.push(path)
}

function addConflict(conflicts, path) {
  if (!conflicts.includes(path)) conflicts.push(path)
}

function isFinitePercent(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
}

function isKnownDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)
}

function checkResult({
  check_id,
  title,
  question,
  status,
  facts,
  missing_fields = [],
  conflicting_fields = [],
  review_flags = [],
  action,
  summary,
  priority = 'HIGH',
}) {
  const provenance = diagnosticProvenanceForRule(check_id)
  return {
    check_id,
    title,
    question,
    status,
    priority,
    blocking: BLOCKING_STATUSES.has(status),
    summary,
    action,
    facts,
    missing_fields: unique(missing_fields),
    conflicting_fields: unique(conflicting_fields),
    review_flags,
    implementation_status: 'IMPLEMENTED',
    clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
    provenance,
  }
}

function statusFromIssues({ missing, conflicts, reviewFlags }) {
  if (conflicts.length > 0) return STATUS.CONFLICTING
  if (missing.length > 0) return STATUS.NEEDS_INFORMATION
  if (reviewFlags.length > 0) return STATUS.REVIEW_REQUIRED
  return STATUS.SATISFIED
}

function evaluateDiagnosis(caseData) {
  const d = caseData.diagnosis
  const facts = [
    fact('diagnosis.primary_site', 'Primary site', d.primary_site),
    fact('diagnosis.status', 'Diagnosis status', d.status),
    fact('diagnosis.disease_type', 'Disease type', d.disease_type),
  ]

  if (!isDiagnosticUnknown(d.primary_site) && d.primary_site !== 'BREAST') {
    return checkResult({
      check_id: 'DX-001',
      title: 'Confirmed breast primary',
      question: 'Is a breast primary explicitly documented?',
      status: STATUS.OUT_OF_SCOPE,
      facts,
      action: 'Use the breast pathway only after the case is confirmed as a breast primary.',
      summary: 'The supplied primary site is outside this breast-specific pathway.',
    })
  }

  if (d.status === 'NOT_CONFIRMED') {
    return checkResult({
      check_id: 'DX-001',
      title: 'Confirmed breast primary',
      question: 'Is a breast primary explicitly documented?',
      status: STATUS.NOT_CONFIRMED,
      facts,
      action: 'Document or verify the diagnostic conclusion before evaluating breast-cancer readiness.',
      summary: 'The record explicitly says the diagnosis is not confirmed.',
    })
  }

  const missing = []
  if (isDiagnosticUnknown(d.primary_site)) addMissing(missing, 'diagnosis.primary_site')
  if (isDiagnosticUnknown(d.status)) addMissing(missing, 'diagnosis.status')
  if (isDiagnosticUnknown(d.disease_type)) addMissing(missing, 'diagnosis.disease_type')

  return checkResult({
    check_id: 'DX-001',
    title: 'Confirmed breast primary',
    question: 'Is a breast primary explicitly documented?',
    status: statusFromIssues({ missing, conflicts: [], reviewFlags: [] }),
    facts,
    missing_fields: missing,
    action: missing.length > 0
      ? 'Complete the explicit primary-site and diagnosis fields; no diagnosis is inferred.'
      : 'No action for this check.',
    summary: missing.length > 0
      ? 'A confirmed breast diagnosis cannot be established from the supplied fields.'
      : 'A confirmed breast primary is explicitly recorded.',
  })
}

function evaluatePathology(caseData, diagnosisCheck) {
  const d = caseData.diagnosis
  const facts = [
    fact('diagnosis.histology', 'Histology', d.histology),
    fact('diagnosis.invasive', 'Invasive status', d.invasive),
    fact('diagnosis.grade', 'Histologic grade', d.grade),
  ]
  const missing = []
  const conflicts = []

  if (diagnosisCheck.status === STATUS.OUT_OF_SCOPE) {
    return checkResult({
      check_id: 'DX-002',
      title: 'Pathology characterization',
      question: 'Is the core pathology characterization present and consistent?',
      status: STATUS.OUT_OF_SCOPE,
      facts,
      action: 'Resolve the primary-site scope before applying breast pathology checks.',
      summary: 'Pathology characterization is not evaluated outside the breast pathway.',
    })
  }
  if (diagnosisCheck.status === STATUS.NOT_CONFIRMED) {
    return checkResult({
      check_id: 'DX-002',
      title: 'Pathology characterization',
      question: 'Is the core pathology characterization present and consistent?',
      status: STATUS.NOT_CONFIRMED,
      facts,
      action: 'Confirm the diagnosis before relying on pathology characterization.',
      summary: 'Pathology characterization is downstream of explicit diagnostic confirmation.',
    })
  }

  if (isDiagnosticUnknown(d.histology)) addMissing(missing, 'diagnosis.histology')
  if (isDiagnosticUnknown(d.invasive)) addMissing(missing, 'diagnosis.invasive')
  if (isDiagnosticUnknown(d.grade)) addMissing(missing, 'diagnosis.grade')

  if (d.disease_type === 'DCIS' && d.invasive === true) {
    addConflict(conflicts, 'diagnosis.disease_type')
    addConflict(conflicts, 'diagnosis.invasive')
  }
  if (d.disease_type === 'INVASIVE_CARCINOMA' && d.invasive === false) {
    addConflict(conflicts, 'diagnosis.disease_type')
    addConflict(conflicts, 'diagnosis.invasive')
  }

  return checkResult({
    check_id: 'DX-002',
    title: 'Pathology characterization',
    question: 'Is the core pathology characterization present and consistent?',
    status: statusFromIssues({ missing, conflicts, reviewFlags: [] }),
    facts,
    missing_fields: missing,
    conflicting_fields: conflicts,
    action: conflicts.length > 0
      ? 'Reconcile the disease type and invasive-status entries against the pathology report.'
      : missing.length > 0
        ? 'Complete histology, invasive status, and grade from the pathology report; do not infer them.'
        : 'No action for this check.',
    summary: conflicts.length > 0
      ? 'Pathology fields contain incompatible values.'
      : missing.length > 0
        ? 'Core pathology characterization is incomplete.'
        : 'Core pathology characterization is present and internally consistent.',
  })
}

function assessHormoneReceptor(key, value, missing, conflicts, reviewFlags, facts) {
  const prefix = `biomarkers.${key}`
  const label = key.toUpperCase()
  facts.push(fact(`${prefix}.status`, `${label} status`, value.status))
  facts.push(fact(`${prefix}.percent`, `${label} positive nuclei`, value.percent))
  facts.push(fact(`${prefix}.method`, `${label} method`, value.method))
  facts.push(fact(`${prefix}.control_status`, `${label} controls`, value.control_status))

  if (UNRESOLVED_BIOMARKER_STATUSES.has(value.status)) {
    addMissing(missing, `${prefix}.status`)
    return
  }
  if (!COMPLETE_RECEPTOR_STATUSES.has(value.status)) {
    addConflict(conflicts, `${prefix}.status`)
    return
  }
  if (isDiagnosticUnknown(value.percent)) {
    addMissing(missing, `${prefix}.percent`)
  } else if (!isFinitePercent(value.percent)) {
    addConflict(conflicts, `${prefix}.percent`)
  } else if (value.status === BIOMARKER_STATUS.NEGATIVE && value.percent >= 1) {
    addConflict(conflicts, `${prefix}.percent`)
  } else if (value.status === BIOMARKER_STATUS.POSITIVE && value.percent < 1) {
    addConflict(conflicts, `${prefix}.percent`)
  } else if (value.status === BIOMARKER_STATUS.LOW_POSITIVE && (value.percent < 1 || value.percent > 10)) {
    addConflict(conflicts, `${prefix}.percent`)
  }

  if (isDiagnosticUnknown(value.method)) addMissing(missing, `${prefix}.method`)
  if (isDiagnosticUnknown(value.control_status)) {
    reviewFlags.push({
      field: `${prefix}.control_status`,
      reason: `${label} control status is not recorded.`,
      action: 'Verify the control statement in the original pathology report.',
    })
  } else if (value.control_status === 'ABSENT' || value.control_status === 'UNACCEPTABLE') {
    reviewFlags.push({
      field: `${prefix}.control_status`,
      reason: `${label} controls are ${value.control_status.toLowerCase().replace('_', ' ')}.`,
      action: 'Route the result for pathology adjudication before treating it as resolved.',
    })
  }

  if (value.status === BIOMARKER_STATUS.LOW_POSITIVE) {
    reviewFlags.push({
      field: `${prefix}.status`,
      reason: `${label} is reported as low positive and requires explicit clinical/pathology review.`,
      action: 'Review the low-positive comment and local adjudication procedure.',
    })
  }
}

function assessHER2(value, missing, conflicts, reviewFlags, facts) {
  const prefix = 'biomarkers.her2'
  facts.push(fact(`${prefix}.status`, 'HER2 status', value.status))
  facts.push(fact(`${prefix}.method`, 'HER2 method', value.method))
  facts.push(fact(`${prefix}.ihc_score`, 'HER2 IHC score', value.ihc_score))
  facts.push(fact(`${prefix}.ish_result`, 'HER2 ISH result', value.ish_result))

  if (UNRESOLVED_BIOMARKER_STATUSES.has(value.status)) addMissing(missing, `${prefix}.status`)
  if (!UNRESOLVED_BIOMARKER_STATUSES.has(value.status) && !HER2_RESOLVED_STATUSES.has(value.status)) {
    addConflict(conflicts, `${prefix}.status`)
  }
  if (isDiagnosticUnknown(value.method)) addMissing(missing, `${prefix}.method`)
  if (!isDiagnosticUnknown(value.ihc_score) && !VALID_IHC_SCORES.has(value.ihc_score)) {
    addConflict(conflicts, `${prefix}.ihc_score`)
  }
  if (!isDiagnosticUnknown(value.method) && !VALID_METHODS.has(value.method)) {
    addConflict(conflicts, `${prefix}.method`)
  }
  if (!isDiagnosticUnknown(value.ish_result) && !Object.values(HER2_ISH_RESULT).includes(value.ish_result)) {
    addConflict(conflicts, `${prefix}.ish_result`)
  }

  const usesIhc = value.method === 'IHC' || value.method === 'IHC_AND_ISH'
  const usesIsh = value.method === 'ISH' || value.method === 'IHC_AND_ISH'
  if (usesIhc && isDiagnosticUnknown(value.ihc_score)) addMissing(missing, `${prefix}.ihc_score`)
  if (usesIsh && isDiagnosticUnknown(value.ish_result)) addMissing(missing, `${prefix}.ish_result`)

  if (usesIhc && value.ihc_score === '2+') {
    if ([DIAGNOSTIC_UNKNOWN, HER2_ISH_RESULT.NOT_PERFORMED, HER2_ISH_RESULT.PENDING].includes(value.ish_result)) {
      addMissing(missing, `${prefix}.ish_result`)
    } else if (value.ish_result === HER2_ISH_RESULT.INDETERMINATE) {
      reviewFlags.push({
        field: `${prefix}.ish_result`,
        reason: 'HER2 IHC 2+ has an indeterminate ISH result.',
        action: 'Route the HER2 result for pathology resolution.',
      })
    }
  }

  if (usesIhc && value.ihc_score === '3+' && value.status === BIOMARKER_STATUS.NEGATIVE) {
    addConflict(conflicts, `${prefix}.status`)
  }
  if (usesIhc && ['0', '1+'].includes(value.ihc_score) && value.status === BIOMARKER_STATUS.POSITIVE) {
    addConflict(conflicts, `${prefix}.status`)
  }
  if (value.ish_result === HER2_ISH_RESULT.AMPLIFIED && value.status === BIOMARKER_STATUS.NEGATIVE) {
    addConflict(conflicts, `${prefix}.status`)
  }
  if (value.ish_result === HER2_ISH_RESULT.NOT_AMPLIFIED && value.status === BIOMARKER_STATUS.POSITIVE) {
    addConflict(conflicts, `${prefix}.status`)
  }
}

function evaluateBiomarkers(caseData, diagnosisCheck) {
  const biomarkers = caseData.biomarkers
  const facts = []
  const missing = []
  const conflicts = []
  const reviewFlags = []

  if (diagnosisCheck.status === STATUS.OUT_OF_SCOPE) {
    return checkResult({
      check_id: 'DX-003',
      title: 'ER / PR / HER2 profile',
      question: 'Are the core breast biomarker results documented with enough detail to review?',
      status: STATUS.OUT_OF_SCOPE,
      facts,
      action: 'Resolve the primary-site scope before applying breast biomarker checks.',
      summary: 'Biomarker completeness is not evaluated outside the breast pathway.',
    })
  }

  assessHormoneReceptor('er', biomarkers.er, missing, conflicts, reviewFlags, facts)
  assessHormoneReceptor('pr', biomarkers.pr, missing, conflicts, reviewFlags, facts)
  assessHER2(biomarkers.her2, missing, conflicts, reviewFlags, facts)

  return checkResult({
    check_id: 'DX-003',
    title: 'ER / PR / HER2 profile',
    question: 'Are the core breast biomarker results documented with enough detail to review?',
    status: statusFromIssues({ missing, conflicts, reviewFlags }),
    facts,
    missing_fields: missing,
    conflicting_fields: conflicts,
    review_flags: reviewFlags,
    action: conflicts.length > 0
      ? 'Reconcile receptor status with the quantitative and IHC/ISH details in the pathology report.'
      : missing.length > 0
        ? 'Complete the unresolved receptor result details; an IHC 2+ HER2 result needs an explicit resolving ISH result.'
        : reviewFlags.length > 0
          ? 'Keep the biomarker profile visible to a qualified reviewer and resolve the flagged interpretation issue.'
          : 'No action for this check.',
    summary: conflicts.length > 0
      ? 'Biomarker values are internally inconsistent.'
      : missing.length > 0
        ? 'One or more core biomarker results are unresolved or lack required detail.'
        : reviewFlags.length > 0
          ? 'Core biomarker values are present, with an explicit review flag.'
          : 'ER, PR, and HER2 results are documented for review.',
  })
}

function evaluateSpecimen(caseData, diagnosisCheck) {
  const specimen = caseData.specimen
  const facts = [
    fact('specimen.specimen_id', 'Specimen identifier', specimen.specimen_id),
    fact('specimen.type', 'Specimen type', specimen.type),
    fact('specimen.collection_date', 'Collection date', specimen.collection_date),
    fact('specimen.report_id', 'Report identifier', specimen.report_id),
    fact('specimen.report_date', 'Report date', specimen.report_date),
    fact('specimen.adequacy', 'Tissue adequacy', specimen.adequacy),
    fact('specimen.source_document', 'Source document', specimen.source_document),
  ]
  const missing = []
  const conflicts = []
  const reviewFlags = []
  const required = [
    ['specimen_id', 'Specimen identifier'],
    ['type', 'Specimen type'],
    ['collection_date', 'Collection date'],
    ['report_id', 'Report identifier'],
    ['report_date', 'Report date'],
    ['adequacy', 'Tissue adequacy'],
    ['source_document', 'Source document'],
  ]

  if (diagnosisCheck.status === STATUS.OUT_OF_SCOPE) {
    return checkResult({
      check_id: 'DX-004',
      title: 'Specimen traceability and adequacy',
      question: 'Is the active specimen traceable and adequate or explicitly flagged?',
      status: STATUS.OUT_OF_SCOPE,
      facts,
      action: 'Resolve the primary-site scope before applying this specimen pathway.',
      summary: 'Specimen readiness is not evaluated outside the breast pathway.',
    })
  }

  for (const [key] of required) {
    if (isDiagnosticUnknown(specimen[key])) addMissing(missing, `specimen.${key}`)
  }

  if (isKnownDate(specimen.collection_date) && isKnownDate(specimen.report_date)
    && specimen.report_date < specimen.collection_date) {
    addConflict(conflicts, 'specimen.report_date')
    addConflict(conflicts, 'specimen.collection_date')
  }

  if (['LIMITED', 'EXHAUSTED', 'INSUFFICIENT'].includes(specimen.adequacy)) {
    reviewFlags.push({
      field: 'specimen.adequacy',
      reason: `Specimen is marked ${specimen.adequacy.toLowerCase()}.`,
      action: 'Confirm with pathology whether the available material supports the intended review and whether another specimen is needed.',
    })
  }
  if (specimen.type === 'FNA') {
    reviewFlags.push({
      field: 'specimen.type',
      reason: 'The active specimen is fine-needle aspiration/cytology.',
      action: 'Confirm specimen suitability for the planned pathology and biomarker review; no suitability is inferred.',
    })
  }
  if (isDiagnosticUnknown(specimen.archival_block_available)) {
    reviewFlags.push({
      field: 'specimen.archival_block_available',
      reason: 'Archival-block availability is not recorded.',
      action: 'Verify tissue stewardship options in the pathology record.',
    })
  }

  return checkResult({
    check_id: 'DX-004',
    title: 'Specimen traceability and adequacy',
    question: 'Is the active specimen traceable and adequate or explicitly flagged?',
    status: statusFromIssues({ missing, conflicts, reviewFlags }),
    facts,
    missing_fields: missing,
    conflicting_fields: conflicts,
    review_flags: reviewFlags,
    action: conflicts.length > 0
      ? 'Reconcile specimen and report dates against the source document.'
      : missing.length > 0
        ? 'Complete the specimen and report identifiers, dates, source, and adequacy from the pathology record.'
        : reviewFlags.length > 0
          ? 'Keep the specimen qualification visible for pathology review.'
          : 'No action for this check.',
    summary: conflicts.length > 0
      ? 'Specimen chronology is inconsistent.'
      : missing.length > 0
        ? 'Specimen provenance or adequacy documentation is incomplete.'
        : reviewFlags.length > 0
          ? 'Specimen is traceable, but a qualification requires review.'
          : 'The active specimen is traceable and marked adequate.',
  })
}

function evaluateStaging(caseData, diagnosisCheck) {
  const staging = caseData.staging
  const facts = [
    fact('staging.status', 'Staging status', staging.status),
    fact('staging.stage_group', 'Documented stage group', staging.stage_group),
    fact('staging.t_category', 'T category', staging.t_category),
    fact('staging.n_category', 'N category', staging.n_category),
    fact('staging.m_category', 'M category', staging.m_category),
    fact('staging.basis', 'Staging basis', staging.basis),
    fact('staging.assessed_at', 'Staging assessment date', staging.assessed_at),
  ]
  const missing = []
  const conflicts = []

  if (diagnosisCheck.status === STATUS.OUT_OF_SCOPE) {
    return checkResult({
      check_id: 'DX-005',
      title: 'Stage documentation',
      question: 'Is stage documentation present without silently calculating it?',
      status: STATUS.OUT_OF_SCOPE,
      facts,
      action: 'Resolve the primary-site scope before applying staging checks.',
      summary: 'Staging is not evaluated outside the breast pathway.',
    })
  }

  const required = [
    ['stage_group', 'Documented stage group'],
    ['t_category', 'T category'],
    ['n_category', 'N category'],
    ['m_category', 'M category'],
    ['basis', 'Staging basis'],
    ['assessed_at', 'Staging assessment date'],
  ]
  for (const [key] of required) {
    if (isDiagnosticUnknown(staging[key])) addMissing(missing, `staging.${key}`)
  }
  if (staging.status !== 'DOCUMENTED') addMissing(missing, 'staging.status')

  return checkResult({
    check_id: 'DX-005',
    title: 'Stage documentation',
    question: 'Is stage documentation present without silently calculating it?',
    status: statusFromIssues({ missing, conflicts, reviewFlags: [] }),
    facts,
    missing_fields: missing,
    conflicting_fields: conflicts,
    action: missing.length > 0
      ? 'Document the stage group and supporting T/N/M record. Concordance does not calculate stage.'
      : 'No action for this check.',
    summary: missing.length > 0
      ? 'Staging documentation is incomplete or pending; no stage has been inferred.'
      : 'A documented stage group and supporting staging record are present.',
  })
}

function buildDecisionTrace(checks) {
  return checks.map((check) => ({
    rule_id: check.check_id,
    check_id: check.check_id,
    outcome: check.status,
    summary: check.summary,
    inputs: check.facts.map((item) => ({ path: item.path, value: item.value })),
    provenance: check.provenance,
  }))
}

function aggregateStatus(checks) {
  const diagnosis = checks[0]
  if (diagnosis.status === STATUS.OUT_OF_SCOPE) return 'OUT_OF_SCOPE'
  if (diagnosis.status === STATUS.NOT_CONFIRMED) return 'NOT_CONFIRMED'
  if (checks.some((check) => check.status === STATUS.CONFLICTING)) return 'CONFLICTING'
  if (checks.some((check) => check.status === STATUS.NEEDS_INFORMATION)) return 'INCOMPLETE'
  return 'DOCUMENTATION_COMPLETE'
}

export function evaluateDiagnosticReadiness(rawCase, { evaluatedAt = null } = {}) {
  const caseData = normalizeDiagnosticCase(rawCase)
  const diagnosis = evaluateDiagnosis(caseData)
  const checks = [
    diagnosis,
    evaluatePathology(caseData, diagnosis),
    evaluateBiomarkers(caseData, diagnosis),
    evaluateSpecimen(caseData, diagnosis),
    evaluateStaging(caseData, diagnosis),
  ]
  const missingFields = unique(checks.flatMap((check) => check.missing_fields))
  const conflictingFields = unique(checks.flatMap((check) => check.conflicting_fields))
  const reviewFlags = checks.flatMap((check) => check.review_flags.map((flag) => ({
    check_id: check.check_id,
    ...flag,
  })))
  const status = aggregateStatus(checks)
  const blockingFindings = checks
    .filter((check) => check.blocking)
    .map((check) => ({
      check_id: check.check_id,
      title: check.title,
      status: check.status,
      action: check.action,
    }))
  const nextActions = unique([
    ...checks.filter((check) => check.status !== STATUS.SATISFIED).map((check) => check.action),
    ...reviewFlags.map((flag) => flag.action),
  ])

  return {
    pathway_id: DIAGNOSTIC_PATHWAY_ID,
    pathway_version: DIAGNOSTIC_PATHWAY_VERSION,
    case_id: caseData.case_id || null,
    patient_summary: {
      display_name: caseData.patient.display_name || null,
      mrn: caseData.patient.mrn || null,
      primary_site: caseData.diagnosis.primary_site,
      diagnosis_status: caseData.diagnosis.status,
      disease_type: caseData.diagnosis.disease_type,
      histology: caseData.diagnosis.histology,
      stage_group: caseData.staging.stage_group,
      biomarkers: {
        er: caseData.biomarkers.er.status,
        pr: caseData.biomarkers.pr.status,
        her2: caseData.biomarkers.her2.status,
      },
    },
    readiness_status: status,
    headline: status === 'DOCUMENTATION_COMPLETE'
      ? 'Documentation complete for qualified clinical review'
      : status === 'CONFLICTING'
        ? 'Conflicting diagnostic facts require reconciliation'
        : status === 'OUT_OF_SCOPE'
          ? 'Case is outside the breast diagnostic pathway'
          : status === 'NOT_CONFIRMED'
            ? 'Diagnosis is not explicitly confirmed'
            : 'Diagnostic workup documentation is incomplete',
    summary: {
      checks_total: checks.length,
      satisfied: checks.filter((check) => check.status === STATUS.SATISFIED).length,
      missing: missingFields.length,
      conflicts: conflictingFields.length,
      review_required: reviewFlags.length,
    },
    checks,
    decision_trace: buildDecisionTrace(checks),
    missing_fields: missingFields,
    conflicting_fields: conflictingFields,
    review_flags: reviewFlags,
    blocking_findings: blockingFindings,
    next_actions: nextActions,
    inference_warnings: [
      'Unknown, pending, not-performed, and indeterminate values remain explicit; missing diagnosis or biomarker values are not inferred.',
      'Stage group is not calculated from T/N/M; it is carried as documented input.',
    ],
    staging_inference: false,
    source_registry: {
      status: 'UNVERIFIED',
      clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
    },
    evaluated_at: evaluatedAt ? new Date(evaluatedAt).toISOString() : null,
    input_case: caseData,
  }
}
