const SOURCE_STATUSES = new Set([
  'CURRENT',
  'VERIFIED',
  'REVIEW_DUE',
  'SUPERSEDED',
  'WITHDRAWN',
  'UNVERIFIED',
])

const SOURCE_TYPES = new Set([
  'REGULATORY',
  'REGULATORY_CLEARANCE',
  'CLINICAL_TRIAL',
  'CLINICAL_GUIDELINE',
  'PEER_REVIEWED_STUDY',
  'SYSTEMATIC_REVIEW',
  'MANUFACTURER',
  'PAYER_POLICY',
  'INSTITUTIONAL',
  'OTHER',
])

const CLAIM_TYPES = new Set([
  'GUIDELINE_RECOMMENDATION',
  'REGULATORY_INDICATION',
  'ELIGIBILITY_CRITERION',
  'SPECIMEN_REQUIREMENT',
  'TIMING_REQUIREMENT',
  'MODALITY_REQUIREMENT',
  'TURNAROUND_ESTIMATE',
  'MANUFACTURER_CLAIM',
  'COVERAGE_INFORMATION',
  'CLINICAL_CONTEXT',
])

const CLAIM_REVIEW_STATUSES = new Set([
  'UNREVIEWED',
  'AUTHOR_REVIEWED',
  'CLINICALLY_REVIEWED',
  'REJECTED',
  'SUPERSEDED',
])

const IMPLEMENTATION_STATUSES = new Set([
  'IMPLEMENTED',
  'PARTIALLY_IMPLEMENTED',
  'NOT_IMPLEMENTED',
])

const CLINICAL_REVIEW_STATUSES = new Set([
  'NOT_CLINICALLY_REVIEWED',
  'CLINICALLY_REVIEWED',
])

function issue(code, entityType, entityId, message) {
  return { code, entity_type: entityType, entity_id: entityId ?? null, message }
}

function recordDuplicates(records, idKey, entityType, errors) {
  const seen = new Set()
  for (const record of records) {
    const id = record?.[idKey]
    if (!id) {
      errors.push(issue('MISSING_ID', entityType, null, `${entityType} record is missing ${idKey}.`))
    } else if (seen.has(id)) {
      errors.push(issue('DUPLICATE_ID', entityType, id, `Duplicate ${entityType} id: ${id}.`))
    } else {
      seen.add(id)
    }
  }
  return seen
}

function validateSupersession(records, idKey, entityType, errors) {
  const byId = new Map(records.filter((record) => record?.[idKey]).map((record) => [record[idKey], record]))
  const reportedCycles = new Set()

  for (const record of records) {
    const startId = record?.[idKey]
    const target = record?.superseded_by
    if (!startId || !target) continue

    if (!byId.has(target)) {
      errors.push(issue(
        'MISSING_SUPERSESSION_TARGET',
        entityType,
        startId,
        `${entityType} ${startId} is superseded by missing ${entityType} ${target}.`,
      ))
      continue
    }

    const path = []
    const positions = new Map()
    let currentId = startId
    while (currentId && byId.has(currentId)) {
      if (positions.has(currentId)) {
        const cycle = path.slice(positions.get(currentId)).concat(currentId)
        const cycleKey = [...new Set(cycle)].sort().join('|')
        if (!reportedCycles.has(cycleKey)) {
          reportedCycles.add(cycleKey)
          errors.push(issue(
            'CIRCULAR_SUPERSESSION',
            entityType,
            startId,
            `Circular ${entityType} supersession reference: ${cycle.join(' -> ')}.`,
          ))
        }
        break
      }
      positions.set(currentId, path.length)
      path.push(currentId)
      currentId = byId.get(currentId)?.superseded_by || null
    }
  }
}

// Pure registry validation: no I/O, network access, mutation, or patient evaluation.
export function validateEvidenceRegistry({ sources = [], claims = [], rules = [], tests = [] } = {}) {
  const errors = []
  const warnings = []

  const sourceIds = recordDuplicates(sources, 'source_id', 'source', errors)
  const claimIds = recordDuplicates(claims, 'claim_id', 'claim', errors)
  recordDuplicates(rules, 'rule_id', 'rule', errors)
  recordDuplicates(tests, 'test_id', 'test', errors)

  for (const source of sources) {
    if (!SOURCE_STATUSES.has(source.status)) {
      errors.push(issue(
        'INVALID_SOURCE_STATUS',
        'source',
        source.source_id,
        `Source ${source.source_id} has invalid status ${String(source.status)}.`,
      ))
    }
    if (!SOURCE_TYPES.has(source.source_type)) {
      errors.push(issue(
        'INVALID_SOURCE_TYPE',
        'source',
        source.source_id,
        `Source ${source.source_id} has invalid source type ${String(source.source_type)}.`,
      ))
    }
    if (source.status === 'UNVERIFIED') {
      warnings.push(issue(
        'SOURCE_UNVERIFIED',
        'source',
        source.source_id,
        `Source ${source.source_id} has not been independently verified.`,
      ))
    }
    if (source.status === 'SUPERSEDED') {
      warnings.push(issue(
        'SOURCE_SUPERSEDED',
        'source',
        source.source_id,
        `Source ${source.source_id} is superseded.`,
      ))
    }
    if (source.status === 'WITHDRAWN') {
      warnings.push(issue(
        'SOURCE_WITHDRAWN',
        'source',
        source.source_id,
        `Source ${source.source_id} is withdrawn.`,
      ))
    }
  }

  for (const claim of claims) {
    const referencedSources = Array.isArray(claim.source_ids) ? claim.source_ids : []
    const locators = Array.isArray(claim.source_locators) ? claim.source_locators : []

    if (referencedSources.length === 0) {
      errors.push(issue(
        'CLAIM_WITHOUT_SOURCE',
        'claim',
        claim.claim_id,
        `Claim ${claim.claim_id} has no source reference.`,
      ))
    }
    for (const sourceId of referencedSources) {
      if (!sourceIds.has(sourceId)) {
        errors.push(issue(
          'MISSING_SOURCE_REFERENCE',
          'claim',
          claim.claim_id,
          `Claim ${claim.claim_id} references missing source ${sourceId}.`,
        ))
      }
      if (!locators.some((locator) => locator?.source_id === sourceId && locator?.locator)) {
        errors.push(issue(
          'MISSING_SOURCE_LOCATOR',
          'claim',
          claim.claim_id,
          `Claim ${claim.claim_id} has no exact locator for source ${sourceId}.`,
        ))
      }
    }
    if (!CLAIM_TYPES.has(claim.claim_type)) {
      errors.push(issue(
        'INVALID_CLAIM_TYPE',
        'claim',
        claim.claim_id,
        `Claim ${claim.claim_id} has invalid type ${String(claim.claim_type)}.`,
      ))
    }
    if (!CLAIM_REVIEW_STATUSES.has(claim.review_status)) {
      errors.push(issue(
        'INVALID_CLAIM_REVIEW_STATUS',
        'claim',
        claim.claim_id,
        `Claim ${claim.claim_id} has invalid review status ${String(claim.review_status)}.`,
      ))
    }
    if (claim.review_status === 'CLINICALLY_REVIEWED' && !claim.reviewed_by) {
      errors.push(issue(
        'CLINICAL_REVIEWER_REQUIRED',
        'claim',
        claim.claim_id,
        `Clinically reviewed claim ${claim.claim_id} must identify its reviewer.`,
      ))
    }
  }

  for (const rule of rules) {
    const supportingClaims = Array.isArray(rule.supporting_claim_ids)
      ? rule.supporting_claim_ids
      : []
    if (supportingClaims.length === 0) {
      warnings.push(issue(
        'RULE_WITHOUT_SUPPORTING_CLAIM',
        'rule',
        rule.rule_id,
        `Rule ${rule.rule_id} has no supporting claim.`,
      ))
    }
    for (const claimId of supportingClaims) {
      if (!claimIds.has(claimId)) {
        errors.push(issue(
          'MISSING_CLAIM_REFERENCE',
          'rule',
          rule.rule_id,
          `Rule ${rule.rule_id} references missing claim ${claimId}.`,
        ))
      }
    }
    if (!IMPLEMENTATION_STATUSES.has(rule.implementation_status)) {
      errors.push(issue(
        'INVALID_IMPLEMENTATION_STATUS',
        'rule',
        rule.rule_id,
        `Rule ${rule.rule_id} has invalid implementation status ${String(rule.implementation_status)}.`,
      ))
    }
    if (!CLINICAL_REVIEW_STATUSES.has(rule.clinical_review_status)) {
      errors.push(issue(
        'INVALID_CLINICAL_REVIEW_STATUS',
        'rule',
        rule.rule_id,
        `Rule ${rule.rule_id} has invalid clinical review status ${String(rule.clinical_review_status)}.`,
      ))
    }
    if (/^D[2-7]$/.test(rule.decision_id) && rule.implementation_status === 'IMPLEMENTED') {
      errors.push(issue(
        'TIER2_MARKED_IMPLEMENTED',
        'rule',
        rule.rule_id,
        `Tier-2 rule ${rule.rule_id} cannot be marked fully implemented through metadata.`,
      ))
    }
  }

  for (const test of tests) {
    const supportingClaims = Array.isArray(test.claim_ids) ? test.claim_ids : []
    for (const claimId of supportingClaims) {
      if (!claimIds.has(claimId)) {
        errors.push(issue(
          'MISSING_CLAIM_REFERENCE',
          'test',
          test.test_id,
          `Test ${test.test_id} references missing claim ${claimId}.`,
        ))
      }
    }
  }

  validateSupersession(sources, 'source_id', 'source', errors)
  validateSupersession(claims, 'claim_id', 'claim', errors)

  return { valid: errors.length === 0, errors, warnings }
}

export const EVIDENCE_ENUMS = {
  source_statuses: [...SOURCE_STATUSES],
  source_types: [...SOURCE_TYPES],
  claim_types: [...CLAIM_TYPES],
  claim_review_statuses: [...CLAIM_REVIEW_STATUSES],
  implementation_statuses: [...IMPLEMENTATION_STATUSES],
  clinical_review_statuses: [...CLINICAL_REVIEW_STATUSES],
}
