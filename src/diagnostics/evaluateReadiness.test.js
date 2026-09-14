import { describe, expect, it } from 'vitest'
import {
  BIOMARKER_STATUS,
  CONTROL_STATUS,
  DIAGNOSTIC_UNKNOWN,
  createDiagnosticCase,
} from './diagnosticCase.js'
import { evaluateDiagnosticReadiness } from './evaluateDiagnosticReadiness.js'

function mergeRecords(base, override) {
  if (!override || typeof override !== 'object' || Array.isArray(override)) return override ?? base
  const result = { ...base }
  for (const [key, value] of Object.entries(override)) {
    result[key] = value && typeof value === 'object' && !Array.isArray(value)
      ? mergeRecords(base?.[key] || {}, value)
      : value
  }
  return result
}

function completeCase(overrides = {}) {
  const base = createDiagnosticCase({
    case_id: 'dx-complete-001',
    patient: { display_name: 'Synthetic, Patient', mrn: 'SYN-001' },
    diagnosis: {
      primary_site: 'BREAST',
      status: 'CONFIRMED',
      disease_type: 'INVASIVE_CARCINOMA',
      histology: 'IDC',
      invasive: true,
      grade: '2',
    },
    specimen: {
      specimen_id: 'SP-001',
      type: 'CORE_BIOPSY',
      collection_date: '2026-08-01',
      report_id: 'PATH-001',
      report_date: '2026-08-03',
      adequacy: 'ADEQUATE',
      archival_block_available: true,
      source_document: 'PATHOLOGY_REPORT',
    },
    biomarkers: {
      er: {
        status: BIOMARKER_STATUS.POSITIVE,
        percent: 70,
        method: 'IHC',
        control_status: CONTROL_STATUS.PRESENT_ACCEPTABLE,
        reported_at: '2026-08-03',
      },
      pr: {
        status: BIOMARKER_STATUS.POSITIVE,
        percent: 40,
        method: 'IHC',
        control_status: CONTROL_STATUS.PRESENT_ACCEPTABLE,
        reported_at: '2026-08-03',
      },
      her2: {
        status: BIOMARKER_STATUS.NEGATIVE,
        method: 'IHC_AND_ISH',
        ihc_score: '1+',
        ish_result: 'NOT_AMPLIFIED',
        reported_at: '2026-08-03',
      },
    },
    staging: {
      status: 'DOCUMENTED',
      stage_group: 'II',
      t_category: 'cT2',
      n_category: 'cN0',
      m_category: 'cM0',
      basis: 'CLINICAL',
      assessed_at: '2026-08-04',
    },
  })
  return createDiagnosticCase(mergeRecords(base, overrides))
}

describe('diagnostic readiness evaluator', () => {
  it('returns a complete, auditable result for a coherent case', () => {
    const result = evaluateDiagnosticReadiness(completeCase())

    expect(result.pathway_id).toBe('BREAST_DIAGNOSTIC_READINESS')
    expect(result.readiness_status).toBe('DOCUMENTATION_COMPLETE')
    expect(result.summary).toMatchObject({ checks_total: 5, satisfied: 5, missing: 0, conflicts: 0 })
    expect(result.checks).toHaveLength(5)
    expect(result.checks.every((check) => check.status === 'SATISFIED')).toBe(true)
    expect(result.blocking_findings).toEqual([])
    expect(result.review_flags).toEqual([])
    expect(result.checks[0].provenance.source_ids).toContain('DX-SRC-NCI-DIAGNOSIS')
    expect(result.decision_trace).toHaveLength(5)
  })

  it('keeps unknown, pending, and not-performed facts explicit instead of inferring them', () => {
    const result = evaluateDiagnosticReadiness(createDiagnosticCase({
      case_id: 'dx-unknown-001',
      diagnosis: { primary_site: 'BREAST', status: 'CONFIRMED', disease_type: 'INVASIVE_CARCINOMA' },
      specimen: { type: 'CORE_BIOPSY', adequacy: 'UNKNOWN' },
      biomarkers: {
        er: { status: DIAGNOSTIC_UNKNOWN },
        pr: { status: 'PENDING' },
        her2: { status: 'NOT_PERFORMED' },
      },
      staging: { status: 'UNKNOWN' },
    }))

    expect(result.readiness_status).toBe('INCOMPLETE')
    expect(result.summary.missing).toBeGreaterThan(0)
    expect(result.missing_fields).toEqual(expect.arrayContaining([
      'diagnosis.histology',
      'diagnosis.invasive',
      'diagnosis.grade',
      'specimen.collection_date',
      'specimen.adequacy',
      'biomarkers.er.status',
      'biomarkers.pr.status',
      'biomarkers.her2.status',
      'staging.stage_group',
    ]))
    expect(result.inference_warnings).toEqual(expect.arrayContaining([
      expect.stringContaining('not inferred'),
      expect.stringContaining('not calculated'),
    ]))
    expect(result.checks.find((check) => check.check_id === 'DX-003').facts).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'biomarkers.pr.status', value: 'PENDING' }),
      expect.objectContaining({ path: 'biomarkers.her2.status', value: 'NOT_PERFORMED' }),
    ]))
  })

  it('returns conflicting when supplied pathology and biomarker facts disagree', () => {
    const result = evaluateDiagnosticReadiness(completeCase({
      diagnosis: { disease_type: 'DCIS', invasive: true },
      biomarkers: {
        er: { status: BIOMARKER_STATUS.POSITIVE, percent: 0, method: 'IHC', control_status: CONTROL_STATUS.PRESENT_ACCEPTABLE },
        pr: { status: BIOMARKER_STATUS.POSITIVE, percent: 40, method: 'IHC', control_status: CONTROL_STATUS.PRESENT_ACCEPTABLE },
        her2: { status: BIOMARKER_STATUS.NEGATIVE, method: 'IHC', ihc_score: '3+', ish_result: 'NOT_PERFORMED' },
      },
    }))

    expect(result.readiness_status).toBe('CONFLICTING')
    expect(result.summary.conflicts).toBeGreaterThan(0)
    expect(result.conflicting_fields).toEqual(expect.arrayContaining([
      'diagnosis.disease_type',
      'diagnosis.invasive',
      'biomarkers.er.percent',
      'biomarkers.her2.status',
    ]))
    expect(result.checks.find((check) => check.check_id === 'DX-003').status).toBe('CONFLICTING')
  })

  it('does not accept HER2 IHC 2+ without a resolving ISH result', () => {
    const result = evaluateDiagnosticReadiness(completeCase({
      biomarkers: {
        her2: {
          status: BIOMARKER_STATUS.INDETERMINATE,
          method: 'IHC',
          ihc_score: '2+',
          ish_result: 'NOT_PERFORMED',
        },
      },
    }))

    const biomarkerCheck = result.checks.find((check) => check.check_id === 'DX-003')
    expect(result.readiness_status).toBe('INCOMPLETE')
    expect(biomarkerCheck.status).toBe('NEEDS_INFORMATION')
    expect(biomarkerCheck.missing_fields).toContain('biomarkers.her2.ish_result')
    expect(biomarkerCheck.action).toMatch(/resolving ISH/i)
  })

  it('keeps ER low-positive cases complete but raises an explicit review flag', () => {
    const result = evaluateDiagnosticReadiness(completeCase({
      biomarkers: {
        er: {
          status: BIOMARKER_STATUS.LOW_POSITIVE,
          percent: 5,
          method: 'IHC',
          control_status: CONTROL_STATUS.PRESENT_ACCEPTABLE,
        },
      },
    }))

    expect(result.readiness_status).toBe('DOCUMENTATION_COMPLETE')
    expect(result.review_flags).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'biomarkers.er.status', reason: expect.stringMatching(/low positive/i) }),
    ]))
    expect(result.checks.find((check) => check.check_id === 'DX-003').status).toBe('REVIEW_REQUIRED')
  })

  it('rejects ER-only low-positive semantics when entered as a HER2 status', () => {
    const result = evaluateDiagnosticReadiness(completeCase({
      biomarkers: {
        her2: {
          status: BIOMARKER_STATUS.LOW_POSITIVE,
          method: 'IHC',
          ihc_score: '1+',
          ish_result: 'NOT_AMPLIFIED',
        },
      },
    }))

    expect(result.readiness_status).toBe('CONFLICTING')
    expect(result.checks.find((check) => check.check_id === 'DX-003').conflicting_fields)
      .toContain('biomarkers.her2.status')
  })

  it('does not apply the breast pathway to a non-breast primary', () => {
    const result = evaluateDiagnosticReadiness(completeCase({
      diagnosis: { primary_site: 'LUNG' },
    }))

    expect(result.readiness_status).toBe('OUT_OF_SCOPE')
    expect(result.checks.find((check) => check.check_id === 'DX-001').status).toBe('OUT_OF_SCOPE')
    expect(result.blocking_findings[0].action).toMatch(/breast/i)
  })

  it('does not calculate stage from complete T/N/M components', () => {
    const result = evaluateDiagnosticReadiness(completeCase({
      staging: {
        status: 'PENDING',
        stage_group: DIAGNOSTIC_UNKNOWN,
        t_category: 'cT2',
        n_category: 'cN0',
        m_category: 'cM0',
        basis: 'CLINICAL',
      },
    }))

    expect(result.readiness_status).toBe('INCOMPLETE')
    expect(result.checks.find((check) => check.check_id === 'DX-005').action).toMatch(/does not calculate/i)
    expect(result.staging_inference).toBe(false)
  })
})
