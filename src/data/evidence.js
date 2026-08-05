import sources from '../../files/evidence/sources.json'
import claims from '../../files/evidence/claims.json'
import rules from '../../files/evidence/rules.json'
import tests from '../../files/evidence/tests.json'
import kbSnapshot from '../../files/evidence/kb_snapshot.json'
import { validateEvidenceRegistry } from './evidenceValidation.js'

export const EVIDENCE_SOURCES = sources
export const EVIDENCE_CLAIMS = claims
export const EVIDENCE_RULES = rules
export const EVIDENCE_TESTS = tests
export const EVIDENCE_KB_SNAPSHOT = kbSnapshot

export const EVIDENCE_REGISTRY = {
  sources: EVIDENCE_SOURCES,
  claims: EVIDENCE_CLAIMS,
  rules: EVIDENCE_RULES,
  tests: EVIDENCE_TESTS,
}

const CLAIM_BY_ID = new Map(EVIDENCE_CLAIMS.map((claim) => [claim.claim_id, claim]))
const RULE_BY_ID = new Map(EVIDENCE_RULES.map((rule) => [rule.rule_id, rule]))

// Independent loader facade. Existing KB exports remain available from kb.js.
export function loadEvidenceRegistry() {
  return EVIDENCE_REGISTRY
}

export function validateLoadedEvidenceRegistry() {
  return validateEvidenceRegistry(EVIDENCE_REGISTRY)
}

export function provenanceForRule(ruleId) {
  const rule = RULE_BY_ID.get(ruleId)
  const claimIds = rule?.supporting_claim_ids || []
  const sourceIds = [...new Set(
    claimIds.flatMap((claimId) => CLAIM_BY_ID.get(claimId)?.source_ids || []),
  )]
  return {
    rule_id: ruleId,
    claim_ids: [...claimIds],
    source_ids: sourceIds,
  }
}

export { validateEvidenceRegistry } from './evidenceValidation.js'
