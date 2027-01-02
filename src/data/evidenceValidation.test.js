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
import { CANCERS } from '../cancers/index.js'
import recurrenceAssaysKb from '../../files/recurrence_assays_kb.json'

// 'files/recurrence_assays_kb.json#/a/b/0' -> the value at that place, or undefined.
function resolveLocator(locator) {
  const [file, path] = locator.split('#/')
  expect(file).toBe('files/recurrence_assays_kb.json')
  return path.split('/').reduce((node, key) => node?.[key], recurrenceAssaysKb)
}

// Every row of every cancer, each with the cancer it belongs to.
const ROWS = CANCERS.flatMap((cancer) => [...cancer.table, ...cancer.notYet].map((row) => ({ ...row, cancer: cancer.id })))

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

describe('CON-013 — evidence registry integrity', () => {
  it('loads sources, claims, rules, and tests independently through the KB facade', () => {
    const loaded = loadEvidenceRegistry()
    expect(loaded).toBe(EVIDENCE_REGISTRY)
    expect(loaded.sources).toBe(EVIDENCE_SOURCES)
    expect(loaded.claims).toBe(EVIDENCE_CLAIMS)
    expect(loaded.rules).toBe(EVIDENCE_RULES)
    expect(loaded.tests).toBe(EVIDENCE_TESTS)
  })

  it('every claim references an existing source and a locator that resolves', () => {
    const sourceIds = new Set(EVIDENCE_SOURCES.map((source) => source.source_id))
    for (const claim of EVIDENCE_CLAIMS) {
      expect(claim.source_ids.length).toBeGreaterThan(0)
      for (const sourceId of claim.source_ids) {
        expect(sourceIds.has(sourceId)).toBe(true)
        const locator = claim.source_locators.find((item) => item.source_id === sourceId)?.locator
        expect(locator).toBeTruthy()
        if (locator.startsWith('files/')) expect(resolveLocator(locator), locator).toBeDefined()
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

describe('every row of the test table traces to a source', () => {
  const claimById = new Map(EVIDENCE_CLAIMS.map((claim) => [claim.claim_id, claim]))
  const sourceById = new Map(EVIDENCE_SOURCES.map((source) => [source.source_id, source]))

  it.each(ROWS.map((row) => [row.id, row.cancer]))('%s (%s)', (rowId, cancerId) => {
    expect(EVIDENCE_RULES.find((rule) => rule.rule_id === rowId).cancer).toBe(cancerId)
    const { claim_ids: claimIds, source_ids: sourceIds } = provenanceForRule(rowId)
    expect(claimIds.length).toBeGreaterThan(0)
    expect(sourceIds.length).toBeGreaterThan(0)
    for (const id of claimIds) expect(claimById.has(id)).toBe(true)
    for (const id of sourceIds) {
      expect(sourceById.get(id).status).toBe('VERIFIED')
      expect(sourceById.get(id).url).toMatch(/^https:/)
    }
  })

  it('no row rests on a manufacturer claim alone', () => {
    for (const row of CANCERS.flatMap((cancer) => cancer.table)) {
      const types = provenanceForRule(row.id).source_ids.map((id) => sourceById.get(id).source_type)
      expect(types.some((type) => type !== 'MANUFACTURER'), row.id).toBe(true)
    }
  })

  it('the retired D1 to D7 rules are kept on record but marked as not in use', () => {
    const retired = EVIDENCE_RULES.filter((rule) => rule.retired)
    expect(retired.length).toBe(41)
    expect(retired.every((rule) => rule.implementation_status === 'NOT_IMPLEMENTED')).toBe(true)
    const active = EVIDENCE_RULES.filter((rule) => !rule.retired).map((rule) => rule.rule_id)
    expect(active.sort()).toEqual(ROWS.map((row) => row.id).sort())
  })

  it('nothing claims clinical review', () => {
    expect(EVIDENCE_RULES.every((rule) => rule.clinical_review_status === 'NOT_CLINICALLY_REVIEWED')).toBe(true)
    expect(EVIDENCE_CLAIMS.every((claim) => claim.review_status !== 'CLINICALLY_REVIEWED')).toBe(true)
  })
})
