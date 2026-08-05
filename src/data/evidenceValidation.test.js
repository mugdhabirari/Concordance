import { describe, it, expect } from 'vitest'
import {
  EVIDENCE_CLAIMS,
  EVIDENCE_REGISTRY,
  EVIDENCE_RULES,
  EVIDENCE_SOURCES,
  EVIDENCE_TESTS,
  loadEvidenceRegistry,
  provenanceForRule,
  validateLoadedEvidenceRegistry,
} from './kb.js'
import { validateEvidenceRegistry } from './evidenceValidation.js'
import { createPatient } from './patientModel.js'
import { evaluateSession } from '../engine/evaluate.js'
import { STATUS } from '../engine/status.js'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function registry(overrides = {}) {
  return {
    sources: clone(EVIDENCE_SOURCES),
    claims: clone(EVIDENCE_CLAIMS),
    rules: clone(EVIDENCE_RULES),
    tests: clone(EVIDENCE_TESTS),
    ...overrides,
  }
}

function codes(result) {
  return result.errors.map((error) => error.code)
}

function d1Patient(overrides = {}) {
  return createPatient({
    diagnosis_confirmed: true,
    setting: 'early_operable',
    invasive: true,
    er_status: 'positive',
    pr_status: 'positive',
    her2_status: 'negative',
    treatment_naive: true,
    personal_history_prior_breast_ca: false,
    prior_neoadjuvant_therapy: false,
    prior_adjuvant_chemotherapy: false,
    node_status: 'negative',
    menopausal_status: 'post',
    chemotherapy_already_indicated: false,
    chemotherapy_feasibility: 'feasible',
    patient_declines_chemotherapy: false,
    ecog_performance_status: '1',
    histologic_grade: '2',
    tumor_size_cm: 2,
    recurrence_assay_ordered: 'none',
    germline_testing_done: 'panel',
    ...overrides,
  })
}

describe('CON-013 — evidence registry integrity', () => {
  it('loads sources, claims, rules, and tests independently through the KB facade', () => {
    const loaded = loadEvidenceRegistry()
    expect(loaded).toBe(EVIDENCE_REGISTRY)
    expect(loaded.sources).toBe(EVIDENCE_SOURCES)
    expect(loaded.claims).toBe(EVIDENCE_CLAIMS)
    expect(loaded.rules).toBe(EVIDENCE_RULES)
    expect(loaded.tests).toBe(EVIDENCE_TESTS)
  })

  it('every migrated claim references an existing source and exact locator', () => {
    const sourceIds = new Set(EVIDENCE_SOURCES.map((source) => source.source_id))
    for (const claim of EVIDENCE_CLAIMS) {
      expect(claim.source_ids.length).toBeGreaterThan(0)
      for (const sourceId of claim.source_ids) {
        expect(sourceIds.has(sourceId)).toBe(true)
        expect(claim.source_locators).toContainEqual(expect.objectContaining({
          source_id: sourceId,
          locator: expect.stringContaining('files/recurrence_assays_kb.json#/'),
        }))
      }
    }
  })

  it.each([
    ['source', EVIDENCE_SOURCES, 'source_id'],
    ['claim', EVIDENCE_CLAIMS, 'claim_id'],
    ['rule', EVIDENCE_RULES, 'rule_id'],
  ])('every %s id is unique', (_label, records, key) => {
    const ids = records.map((record) => record[key])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('the migrated registry is structurally valid while retaining explicit warnings', () => {
    const result = validateLoadedEvidenceRegistry()
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.warnings.some((warning) => warning.code === 'SOURCE_UNVERIFIED')).toBe(true)
    expect(result.warnings.some((warning) => warning.code === 'RULE_WITHOUT_SUPPORTING_CLAIM')).toBe(true)
  })

  it('missing source references produce validation errors', () => {
    const claims = clone(EVIDENCE_CLAIMS)
    claims[0].source_ids = ['MISSING-SOURCE']
    claims[0].source_locators = [{ source_id: 'MISSING-SOURCE', locator: 'fixture#/missing' }]
    expect(codes(validateEvidenceRegistry(registry({ claims })))).toContain('MISSING_SOURCE_REFERENCE')
  })

  it('claims with no source produce validation errors', () => {
    const claims = clone(EVIDENCE_CLAIMS)
    claims[0].source_ids = []
    claims[0].source_locators = []
    expect(codes(validateEvidenceRegistry(registry({ claims })))).toContain('CLAIM_WITHOUT_SOURCE')
  })

  it('missing claim references produce validation errors', () => {
    const rules = clone(EVIDENCE_RULES)
    rules[0].supporting_claim_ids = ['MISSING-CLAIM']
    expect(codes(validateEvidenceRegistry(registry({ rules })))).toContain('MISSING_CLAIM_REFERENCE')
  })

  it('duplicate ids produce validation errors', () => {
    const sources = clone(EVIDENCE_SOURCES)
    sources.push(clone(sources[0]))
    expect(codes(validateEvidenceRegistry(registry({ sources })))).toContain('DUPLICATE_ID')
  })

  it('superseded sources are detectable as structured warnings', () => {
    const sources = clone(EVIDENCE_SOURCES)
    sources[0].status = 'SUPERSEDED'
    sources[0].superseded_by = sources[1].source_id
    const result = validateEvidenceRegistry(registry({ sources }))
    expect(result.warnings).toContainEqual(expect.objectContaining({
      code: 'SOURCE_SUPERSEDED',
      entity_id: sources[0].source_id,
    }))
  })

  it('clinically reviewed claims require reviewer information', () => {
    const claims = clone(EVIDENCE_CLAIMS)
    claims[0].review_status = 'CLINICALLY_REVIEWED'
    claims[0].reviewed_by = null
    expect(codes(validateEvidenceRegistry(registry({ claims })))).toContain('CLINICAL_REVIEWER_REQUIRED')
  })

  it('manufacturer claims remain distinguishable from guideline recommendations', () => {
    const manufacturer = EVIDENCE_CLAIMS.find((claim) => claim.claim_type === 'MANUFACTURER_CLAIM')
    const guideline = EVIDENCE_CLAIMS.find((claim) => claim.claim_type === 'GUIDELINE_RECOMMENDATION')
    expect(manufacturer).toBeTruthy()
    expect(guideline).toBeTruthy()
    expect(manufacturer.claim_type).not.toBe(guideline.claim_type)
  })

  it('Tier-2 decisions cannot be marked fully implemented through metadata alone', () => {
    const rules = clone(EVIDENCE_RULES)
    const tier2 = rules.find((rule) => rule.decision_id === 'D2')
    tier2.implementation_status = 'IMPLEMENTED'
    expect(codes(validateEvidenceRegistry(registry({ rules })))).toContain('TIER2_MARKED_IMPLEMENTED')
  })

  it('invalid source statuses produce validation errors', () => {
    const sources = clone(EVIDENCE_SOURCES)
    sources[0].status = 'RECENT'
    expect(codes(validateEvidenceRegistry(registry({ sources })))).toContain('INVALID_SOURCE_STATUS')
  })

  it('circular supersession references produce validation errors', () => {
    const sources = clone(EVIDENCE_SOURCES)
    sources[0].superseded_by = sources[1].source_id
    sources[1].superseded_by = sources[0].source_id
    expect(codes(validateEvidenceRegistry(registry({ sources })))).toContain('CIRCULAR_SUPERSESSION')
  })
})

describe('CON-013 — provenance without clinical behavior changes', () => {
  const today = new Date('2026-08-04')

  it('provides a rule-to-claim-to-source trace for D1 output statements', () => {
    const session = evaluateSession(d1Patient(), { today })
    const d1 = session.decisions.find((decision) => decision.decision_id === 'D1')
    const oncotype = d1.tests.find((test) => test.test_id === 'oncotype_dx')

    expect(d1.provenance).toEqual(provenanceForRule('D1-TRIGGER'))
    expect(d1.utility.provenance).toEqual(provenanceForRule('R-0'))
    expect(oncotype.claim.provenance.rule_id).toBe('D1-CLAIM-ONCOTYPE-DX')
    expect(oncotype.claim.provenance.claim_ids).toContain('CLM-ONCOTYPE-MANUFACTURER-PREDICTIVE')
    expect(oncotype.claim.provenance.source_ids).toContain('S2')
    expect(oncotype.gate_checklist.find((gate) => gate.rule_id === 'E1-2').claim_ids)
      .toContain('CLM-D1-HR-HER2-SCOPE')
  })

  it('preserves existing D1 behavior and visible clinical values', () => {
    const session = evaluateSession(d1Patient(), { today })
    const d1 = session.decisions.find((decision) => decision.decision_id === 'D1')
    const oncotype = d1.tests.find((test) => test.test_id === 'oncotype_dx')

    expect(d1.decision_status).toBe(STATUS.PENDING)
    expect(d1.omission_flag).toBe(true)
    expect(d1.utility.open).toBe(true)
    expect(oncotype.eligibility).toBe('ELIGIBLE')
    expect(oncotype.asco_fit).toBe('recommended')
    expect(oncotype.nice_fit).toBe('option_if_intermediate_risk')
    expect(oncotype.claim.company_claim).toBeTruthy()
    expect(oncotype.claim.neutral_view).toBeTruthy()
  })

  it('preserves Priority-1 confirmed and potential completeness counts', () => {
    const confirmed = evaluateSession(d1Patient(), { today }).completeness_verdict
    expect(confirmed.confirmed_pending).toBe(1)
    expect(confirmed.confirmed_omissions).toBe(1)
    expect(confirmed.potential_omissions).toBe(0)

    const potential = evaluateSession(createPatient({
      diagnosis_confirmed: true,
      germline_testing_done: 'none',
    }), { today }).completeness_verdict
    expect(potential.confirmed_pending).toBe(0)
    expect(potential.confirmed_omissions).toBe(0)
    expect(potential.potential_pending).toBe(1)
    expect(potential.potential_omissions).toBe(1)
  })

  it('keeps every Tier-2 metadata record partially implemented', () => {
    const tier2Rules = EVIDENCE_RULES.filter((rule) => /^D[2-7]$/.test(rule.decision_id))
    expect(tier2Rules.length).toBeGreaterThan(0)
    expect(tier2Rules.every((rule) => rule.implementation_status === 'PARTIALLY_IMPLEMENTED')).toBe(true)
  })
})
