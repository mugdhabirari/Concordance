// Turns a Layer 0 patient profile (see patientProfile.js and
// files/layer0_patient_profile_schema.json) into a ranked list of
// recommended molecular tests, using breast_cancer_kb.json as the only
// source of clinical content.
//
// Each handler below mirrors one entry in the KB's `context_rules` array
// (see files/breast_cancer_kb.json and breast_cancer_knowledge_base.md
// section 3). A handler only decides *whether* its rule applies to the
// current profile and *which tier* (indicated / consider) the result lands
// in — every fact shown on a card (what it detects, what it informs, why it
// matters, timing, modality) is read from the matching biomarker record, not
// authored here.

const TEST_LABELS = {
  er_pr: 'ER / PR receptor testing',
  her2: 'HER2 testing',
  recurrence_assay: 'Genomic recurrence-risk assay',
  pik3ca: 'PIK3CA testing',
  akt_pathway: 'AKT-pathway testing (PIK3CA / AKT1 / PTEN)',
  esr1: 'ESR1 testing',
  germline_brca: 'Germline BRCA1/2 testing',
  pdl1_tnbc: 'PD-L1 testing',
  tumor_agnostic: 'Comprehensive tumor-agnostic NGS panel',
}

function byId(kb, id) {
  const biomarker = kb.biomarkers.find((b) => b.id === id)
  if (!biomarker) throw new Error(`Unknown biomarker id in KB: ${id}`)
  return biomarker
}

function flagOf(kb, ruleId) {
  const rule = kb.context_rules.find((r) => r.id === ruleId)
  return rule ? rule.flag : ''
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// PIK3CA and AKT-pathway are the only biomarkers whose modality genuinely
// flexes between tissue and ctDNA; everything else (IHC, germline, multigene
// expression) keeps its native modality regardless of tissue availability.
function formatModality(biomarker, profile) {
  const mods = biomarker.modality.map((m) => m.toLowerCase())
  const hasTissue = mods.some((m) => m.includes('tissue'))
  const hasCtdna = mods.some((m) => m.includes('ctdna'))
  if (hasTissue && hasCtdna) {
    return profile.tissue_availability === 'limited' ? 'ctDNA (reflex to tissue if negative)' : 'tissue or ctDNA'
  }
  return biomarker.modality.join(' / ')
}

function whyText(biomarker) {
  if (!biomarker.prevalence || biomarker.prevalence === 'n/a') return biomarker.caveat
  return `Prevalence: ${biomarker.prevalence}. ${biomarker.caveat}`
}

function mkTest(kb, id, tier, profile, opts = {}) {
  const biomarker = byId(kb, id)
  return {
    id,
    order: opts.label || TEST_LABELS[id] || `${biomarker.gene} testing`,
    detects: biomarker.detects,
    tier,
    timing: biomarker.timing,
    modality: formatModality(biomarker, profile),
    informs: biomarker.decision,
    why: whyText(biomarker),
  }
}

const RULE_HANDLERS = {
  // Rule A — any new diagnosis: subtype not yet established.
  A(kb, profile) {
    if (profile.subtype !== 'tbd') return { tests: [], notes: [] }
    return {
      tests: [mkTest(kb, 'er_pr', 'indicated', profile), mkTest(kb, 'her2', 'indicated', profile)],
      notes: [`${capitalize(flagOf(kb, 'A'))}.`],
    }
  },

  // Rule B — early-stage HR+/HER2-: genomic recurrence-risk assay.
  B(kb, profile) {
    if (profile.subtype !== 'hrpos' || profile.stage !== 'early') return { tests: [], notes: [] }
    return { tests: [mkTest(kb, 'recurrence_assay', 'indicated', profile)], notes: [] }
  },

  // Rule C — early-stage, high clinical risk: germline BRCA1/2. The KB marks
  // BRCA testing "high-yield" in TNBC (indicated) vs criteria-dependent in
  // HR+/HER2- (consider).
  C(kb, profile) {
    if (profile.stage !== 'early') return { tests: [], notes: [] }
    if (profile.subtype === 'tnbc') return { tests: [mkTest(kb, 'germline_brca', 'indicated', profile)], notes: [] }
    if (profile.subtype === 'hrpos')
      return { tests: [mkTest(kb, 'germline_brca', 'consider', profile)], notes: [] }
    return { tests: [], notes: [] }
  },

  // Rule D — metastatic HR+/HER2-: NGS for PIK3CA + AKT pathway, germline
  // BRCA, ESR1 at progression. Also folds in Rule G's limited-tissue
  // specimen-strategy note, since it only ever applies alongside Rule D here.
  D(kb, profile) {
    if (profile.subtype !== 'hrpos' || profile.stage !== 'advanced') return { tests: [], notes: [] }
    const notes = []
    if (profile.tissue_availability === 'limited') {
      notes.push(`${capitalize(`limited tissue: ${flagOf(kb, 'G')}`)}.`)
    }
    if (profile.treatment_status === 'naive') {
      notes.push(
        'ESR1 testing becomes indicated specifically at progression on endocrine therapy — re-test then rather than upfront.',
      )
    }
    return {
      tests: [
        mkTest(kb, 'pik3ca', 'indicated', profile),
        mkTest(kb, 'akt_pathway', 'indicated', profile),
        mkTest(kb, 'germline_brca', 'indicated', profile),
        mkTest(kb, 'esr1', profile.treatment_status === 'progressed' ? 'indicated' : 'consider', profile),
      ],
      notes,
    }
  },

  // Rule E — metastatic TNBC: PD-L1, germline BRCA, comprehensive
  // tumor-agnostic NGS.
  E(kb, profile) {
    if (profile.subtype !== 'tnbc' || profile.stage !== 'advanced') return { tests: [], notes: [] }
    return {
      tests: [
        mkTest(kb, 'pdl1_tnbc', 'indicated', profile),
        mkTest(kb, 'germline_brca', 'indicated', profile),
        mkTest(kb, 'tumor_agnostic', 'indicated', profile),
      ],
      notes: [],
    }
  },

  // Rule F — HER2- metastatic disease: confirm HER2-low/ultralow status.
  // Scoped to the HR+/HER2- arm — TNBC's HER2-negative status is already
  // implicit in its subtype definition.
  F(kb, profile) {
    if (profile.subtype !== 'hrpos' || profile.stage !== 'advanced') return { tests: [], notes: [] }
    return {
      tests: [mkTest(kb, 'her2', 'indicated', profile, { label: 'Confirm HER2-low / ultralow status' })],
      notes: [],
    }
  },
}

// HER2+ has no explicit context rule in this KB snapshot. germline_brca's own
// "setting" field ("early high-risk & metastatic") isn't subtype-restricted,
// so it still applies; tumor_agnostic's "advanced / refractory" setting
// likewise still applies, as a lower-priority option once HER2-directed
// therapy — the primary driver of management here — has been considered.
function her2posFallback(kb, profile) {
  if (profile.subtype !== 'her2pos') return { tests: [], notes: [] }
  const tests = [mkTest(kb, 'germline_brca', 'consider', profile)]
  if (profile.stage === 'advanced') tests.push(mkTest(kb, 'tumor_agnostic', 'consider', profile))
  return { tests, notes: [] }
}

export function getRecommendations(kb, profile) {
  const results = [
    ...Object.values(RULE_HANDLERS).map((handler) => handler(kb, profile)),
    her2posFallback(kb, profile),
  ]

  const tests = results.flatMap((r) => r.tests)
  const notes = [...new Set(results.flatMap((r) => r.notes))]

  tests.sort((a, b) => (a.tier === 'indicated' ? 0 : 1) - (b.tier === 'indicated' ? 0 : 1))

  return { tests, notes }
}
