// Local provenance registry for the diagnostic-readiness pathway.
// Source records are metadata only; they do not turn this educational prototype
// into a clinically validated decision-support product.

export const DIAGNOSTIC_PATHWAY_ID = 'BREAST_DIAGNOSTIC_READINESS'
export const DIAGNOSTIC_PATHWAY_VERSION = '0.1.0'

export const DIAGNOSTIC_SOURCES = Object.freeze([
  {
    source_id: 'DX-SRC-NCI-DIAGNOSIS',
    organization: 'National Cancer Institute',
    title: 'How Is Breast Cancer Diagnosed?',
    source_type: 'GOVERNMENT_HEALTH_INFORMATION',
    url: 'https://www.cancer.gov/types/breast/diagnosis',
    accessed_date: '2026-09-13',
    status: 'UNVERIFIED',
  },
  {
    source_id: 'DX-SRC-NCI-BIOMARKERS',
    organization: 'National Cancer Institute',
    title: 'Tests for Breast Cancer Biomarkers',
    source_type: 'GOVERNMENT_HEALTH_INFORMATION',
    url: 'https://www.cancer.gov/types/breast/diagnosis/breast-cancer-biomarker-tests',
    accessed_date: '2026-09-13',
    status: 'UNVERIFIED',
  },
  {
    source_id: 'DX-SRC-CAP-PROTOCOLS',
    organization: 'College of American Pathologists',
    title: 'Cancer Protocol Templates — current release',
    source_type: 'CLINICAL_GUIDELINE',
    url: 'https://cap.org/protocols-and-guidelines/cancer-reporting-tools/cancer-protocol-templates',
    accessed_date: '2026-09-13',
    status: 'UNVERIFIED',
  },
  {
    source_id: 'DX-SRC-ASCO-CAP-ERPR',
    organization: 'ASCO / College of American Pathologists',
    title: 'Estrogen and Progesterone Receptor Testing in Breast Cancer: Guideline Update',
    source_type: 'CLINICAL_GUIDELINE',
    url: 'https://ascopubs.org/doi/10.1200/JCO.19.02309',
    accessed_date: '2026-09-13',
    status: 'UNVERIFIED',
  },
  {
    source_id: 'DX-SRC-ASCO-CAP-HER2',
    organization: 'ASCO / College of American Pathologists',
    title: 'Human Epidermal Growth Factor Receptor 2 Testing in Breast Cancer: Guideline Update',
    source_type: 'CLINICAL_GUIDELINE',
    url: 'https://ascopubs.org/doi/10.1200/JCO.22.02864',
    accessed_date: '2026-09-13',
    status: 'UNVERIFIED',
  },
])

export const DIAGNOSTIC_CLAIMS = Object.freeze([
  {
    claim_id: 'DX-CLM-DIAGNOSIS-REPORT',
    statement: 'The pathway evaluates explicit diagnostic and pathology documentation; it does not infer a diagnosis from imaging or symptoms.',
    source_ids: ['DX-SRC-NCI-DIAGNOSIS'],
    review_status: 'AUTHOR_REVIEWED',
  },
  {
    claim_id: 'DX-CLM-BIOMARKER-COVERAGE',
    statement: 'The readiness profile tracks ER, PR, and HER2 biomarker results as core breast-cancer review facts.',
    source_ids: ['DX-SRC-NCI-BIOMARKERS', 'DX-SRC-CAP-PROTOCOLS'],
    review_status: 'AUTHOR_REVIEWED',
  },
  {
    claim_id: 'DX-CLM-ERPR-REPORTING',
    statement: 'ER/PgR review keeps quantitative expression, method, control status, low-positive status, and adjudication flags separate.',
    source_ids: ['DX-SRC-ASCO-CAP-ERPR'],
    review_status: 'AUTHOR_REVIEWED',
  },
  {
    claim_id: 'DX-CLM-HER2-RESOLUTION',
    statement: 'HER2 review does not treat an IHC 2+ result as resolved without an explicit ISH result.',
    source_ids: ['DX-SRC-ASCO-CAP-HER2'],
    review_status: 'AUTHOR_REVIEWED',
  },
  {
    claim_id: 'DX-CLM-STAGE-DOCUMENTATION',
    statement: 'The staging check requires documented stage information and never calculates a stage group from T/N/M inputs.',
    source_ids: ['DX-SRC-NCI-DIAGNOSIS', 'DX-SRC-CAP-PROTOCOLS'],
    review_status: 'AUTHOR_REVIEWED',
  },
])

export const DIAGNOSTIC_RULES = Object.freeze([
  {
    rule_id: 'DX-001',
    title: 'Confirmed breast primary',
    claim_ids: ['DX-CLM-DIAGNOSIS-REPORT'],
    implementation_status: 'IMPLEMENTED',
    clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
  },
  {
    rule_id: 'DX-002',
    title: 'Pathology characterization',
    claim_ids: ['DX-CLM-DIAGNOSIS-REPORT', 'DX-CLM-STAGE-DOCUMENTATION'],
    implementation_status: 'IMPLEMENTED',
    clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
  },
  {
    rule_id: 'DX-003',
    title: 'ER / PR / HER2 profile',
    claim_ids: ['DX-CLM-BIOMARKER-COVERAGE', 'DX-CLM-ERPR-REPORTING', 'DX-CLM-HER2-RESOLUTION'],
    implementation_status: 'IMPLEMENTED',
    clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
  },
  {
    rule_id: 'DX-004',
    title: 'Specimen traceability and adequacy',
    claim_ids: ['DX-CLM-BIOMARKER-COVERAGE', 'DX-CLM-ERPR-REPORTING'],
    implementation_status: 'IMPLEMENTED',
    clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
  },
  {
    rule_id: 'DX-005',
    title: 'Stage documentation',
    claim_ids: ['DX-CLM-STAGE-DOCUMENTATION'],
    implementation_status: 'IMPLEMENTED',
    clinical_review_status: 'NOT_CLINICALLY_REVIEWED',
  },
])

const RULE_BY_ID = new Map(DIAGNOSTIC_RULES.map((rule) => [rule.rule_id, rule]))
const CLAIM_BY_ID = new Map(DIAGNOSTIC_CLAIMS.map((claim) => [claim.claim_id, claim]))

export function diagnosticProvenanceForRule(ruleId) {
  const rule = RULE_BY_ID.get(ruleId)
  const claimIds = [...(rule?.claim_ids || [])]
  const sourceIds = [...new Set(claimIds.flatMap((claimId) => CLAIM_BY_ID.get(claimId)?.source_ids || []))]
  return {
    rule_id: ruleId,
    claim_ids: claimIds,
    source_ids: sourceIds,
  }
}
