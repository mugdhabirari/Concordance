import { describe, expect, it } from 'vitest'
import { DIAGNOSTIC_UNKNOWN } from '../diagnostics/diagnosticCase.js'
import { diagnosticCaseFromFhirBundle, DIAGNOSTIC_DEMO_SYSTEM } from './fhirToDiagnosticCase.js'

function coding(code) {
  return { system: DIAGNOSTIC_DEMO_SYSTEM, code }
}

function extension(name, value) {
  const type = typeof value === 'boolean'
    ? 'Boolean'
    : typeof value === 'number'
      ? (Number.isInteger(value) ? 'Integer' : 'Decimal')
      : name.endsWith('_date') || name.endsWith('_at')
        ? 'DateTime'
        : 'Code'
  return { url: `${DIAGNOSTIC_DEMO_SYSTEM}/extension/${name}`, [`value${type}`]: value }
}

function observation(code, value, extensions = []) {
  return {
    resourceType: 'Observation',
    id: `obs-${code}`,
    code: { coding: [coding(code)] },
    valueCode: value,
    extension: extensions,
  }
}

function completeBundle() {
  return {
    resourceType: 'Bundle',
    id: 'bundle-dx-001',
    type: 'collection',
    entry: [
      {
        resource: {
          resourceType: 'Patient',
          id: 'patient-dx-001',
          name: [{ text: 'Synthetic, Patient' }],
          identifier: [{ type: { coding: [coding('mrn')] }, value: 'SYN-DX-001' }],
        },
      },
      {
        resource: {
          resourceType: 'Condition',
          id: 'condition-dx-001',
          code: { coding: [coding('breast-cancer')] },
          verificationStatus: { coding: [coding('confirmed')] },
          extension: [
            extension('primary_site', 'BREAST'),
            extension('disease_type', 'INVASIVE_CARCINOMA'),
            extension('histology', 'IDC'),
            extension('invasive', true),
            extension('grade', '2'),
          ],
        },
      },
      {
        resource: {
          resourceType: 'Specimen',
          id: 'specimen-dx-001',
          type: { coding: [coding('CORE_BIOPSY')] },
          collection: { collectedDateTime: '2026-08-01' },
          extension: [
            extension('adequacy', 'ADEQUATE'),
            extension('archival_block_available', true),
            extension('source_document', 'PATHOLOGY_REPORT'),
          ],
        },
      },
      {
        resource: {
          resourceType: 'DiagnosticReport',
          id: 'report-dx-001',
          effectiveDateTime: '2026-08-03',
          specimen: [{ reference: 'Specimen/specimen-dx-001' }],
        },
      },
      {
        resource: observation('er-profile', 'POSITIVE', [
          extension('percent', 70), extension('method', 'IHC'),
          extension('control_status', 'PRESENT_ACCEPTABLE'), extension('reported_at', '2026-08-03'),
        ]),
      },
      {
        resource: observation('pr-profile', 'POSITIVE', [
          extension('percent', 40), extension('method', 'IHC'),
          extension('control_status', 'PRESENT_ACCEPTABLE'), extension('reported_at', '2026-08-03'),
        ]),
      },
      {
        resource: observation('her2-profile', 'NEGATIVE', [
          extension('method', 'IHC_AND_ISH'), extension('ihc_score', '1+'),
          extension('ish_result', 'NOT_AMPLIFIED'), extension('reported_at', '2026-08-03'),
        ]),
      },
      {
        resource: observation('stage-profile', 'DOCUMENTED', [
          extension('stage_group', 'II'), extension('t_category', 'cT2'),
          extension('n_category', 'cN0'), extension('m_category', 'cM0'),
          extension('basis', 'CLINICAL'), extension('assessed_at', '2026-08-04'),
        ]),
      },
    ],
  }
}

describe('diagnostic FHIR adapter', () => {
  it('maps the supported local FHIR profile into the canonical diagnostic case', () => {
    const result = diagnosticCaseFromFhirBundle(completeBundle())

    expect(result).toMatchObject({
      case_id: 'bundle-dx-001',
      patient: { display_name: 'Synthetic, Patient', mrn: 'SYN-DX-001' },
      diagnosis: {
        primary_site: 'BREAST',
        status: 'CONFIRMED',
        disease_type: 'INVASIVE_CARCINOMA',
        histology: 'IDC',
        invasive: true,
        grade: '2',
      },
      specimen: {
        specimen_id: 'specimen-dx-001',
        type: 'CORE_BIOPSY',
        collection_date: '2026-08-01',
        report_id: 'report-dx-001',
        report_date: '2026-08-03',
        adequacy: 'ADEQUATE',
        archival_block_available: true,
        source_document: 'PATHOLOGY_REPORT',
      },
      biomarkers: {
        er: expect.objectContaining({ status: 'POSITIVE', percent: 70, method: 'IHC' }),
        pr: expect.objectContaining({ status: 'POSITIVE', percent: 40, method: 'IHC' }),
        her2: expect.objectContaining({ status: 'NEGATIVE', ihc_score: '1+', ish_result: 'NOT_AMPLIFIED' }),
      },
      staging: {
        status: 'DOCUMENTED',
        stage_group: 'II',
        t_category: 'cT2',
        n_category: 'cN0',
        m_category: 'cM0',
        basis: 'CLINICAL',
      },
    })
    expect(result.evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ resource_type: 'DiagnosticReport', resource_id: 'report-dx-001' }),
      expect.objectContaining({ resource_type: 'Observation', resource_id: 'obs-er-profile' }),
    ]))
  })

  it('preserves unsupported or malformed values as explicit unknowns', () => {
    const bundle = completeBundle()
    bundle.entry.find((entry) => entry.resource.resourceType === 'Condition').resource.extension
      .find((item) => item.url.endsWith('/primary_site')).valueCode = 'NOT_BREAST'
    bundle.entry.find((entry) => entry.resource.id === 'obs-her2-profile').resource.valueCode = 'MADE_UP'
    bundle.entry.find((entry) => entry.resource.id === 'obs-stage-profile').resource.extension = []

    const result = diagnosticCaseFromFhirBundle(bundle)
    expect(result.diagnosis.primary_site).toBe('NOT_BREAST')
    expect(result.biomarkers.her2.status).toBe(DIAGNOSTIC_UNKNOWN)
    expect(result.staging.stage_group).toBe(DIAGNOSTIC_UNKNOWN)
    expect(result.evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ resource_id: 'obs-her2-profile', mapping_status: 'UNSUPPORTED_VALUE' }),
    ]))
  })

  it('rejects malformed bundles instead of creating an empty case', () => {
    expect(() => diagnosticCaseFromFhirBundle(null)).toThrow(/FHIR Bundle/i)
    expect(() => diagnosticCaseFromFhirBundle({ resourceType: 'Bundle', entry: [] })).toThrow(/Patient/i)
    expect(() => diagnosticCaseFromFhirBundle({ resourceType: 'Patient' })).toThrow(/FHIR Bundle/i)
  })

  it('does not use network access or derive stage from component observations', () => {
    const bundle = completeBundle()
    const stage = bundle.entry.find((entry) => entry.resource.id === 'obs-stage-profile').resource
    stage.valueCode = 'PENDING'
    stage.extension = [extension('t_category', 'cT2'), extension('n_category', 'cN0'), extension('m_category', 'cM0')]

    const result = diagnosticCaseFromFhirBundle(bundle)
    expect(result.staging.stage_group).toBe(DIAGNOSTIC_UNKNOWN)
    expect(result.staging.status).toBe('PENDING')
  })
})
