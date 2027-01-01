// The breast cancer test table. All the breast medicine is here and in tree.js and type.js.
//
// One row per test and moment. A row is allowed in only if the FDA lists the test as a
// companion diagnostic, or a guideline body (ASCO, NCCN, ESMO, NICE) recommends it for a
// breast cancer decision. Every row id has a matching rule in files/evidence/rules.json
// that links it to claims and sources.
//
// To add a test or follow a new guideline, add or edit a row here and its evidence
// records. checker.js never changes and never names a test.

import { isUnknown } from '../../data/unknown.js'
import { no, unsure, when, yes } from '../../engine/conditions.js'
import { monthsSince } from '../../engine/dates.js'
import { onOrAfter } from '../../engine/history.js'
import { cmpEq, cmpIn, cmpGt, triOr, TRI_UNKNOWN } from '../../engine/triLogic.js'

export const SITUATION = Object.freeze({
  NEW_DIAGNOSIS: 'NEW_DIAGNOSIS',
  AFTER_SURGERY: 'AFTER_SURGERY',
  FINISHING_HORMONES: 'FINISHING_HORMONES',
  STARTING_TREATMENT: 'STARTING_TREATMENT',
  ON_FIRST_TREATMENT: 'ON_FIRST_TREATMENT',
  PROGRESSED: 'PROGRESSED',
})

const S = SITUATION
const HR = 'HR_POS_HER2_NEG'
const TNBC = 'TNBC'
const METASTATIC = [S.STARTING_TREATMENT, S.ON_FIRST_TREATMENT, S.PROGRESSED]

// The camizestrant trial tested every 2 to 3 months. No guideline states an interval, so
// 3 months is a placeholder that still needs clinical review.
export const ESR1_REPEAT_AFTER_MONTHS = 3
export const ESR1_START_AFTER_MONTHS = 6

// ── Who each test is for ─────────────────────────────────────────────────────
function inheritedTestAtDiagnosis(p) {
  return when(
    triOr(
      isUnknown(p.age) ? TRI_UNKNOWN : Number(p.age) <= 65,
      cmpIn(p.family_history_breast_ovarian, ['limited', 'significant']),
      cmpEq(p.ancestry_high_risk_founder, true),
      cmpEq(p.personal_history_prior_breast_ca, true),
    ),
    {
      why: 'Over 65 with no family history, ancestry or earlier breast cancer on record.',
      need: isUnknown(p.age) ? 'age' : 'family history, ancestry and any earlier breast cancer (the patient is over 65)',
    },
  )
}

function recurrenceScoreFits(p) {
  if (isUnknown(p.node_status)) return unsure('number of positive lymph nodes')
  if (p.node_status === '4_plus') return no('The guidelines do not support a recurrence score with 4 or more positive nodes.')
  if (p.node_status !== '1_to_3') return yes
  return when(triOr(cmpEq(p.menopausal_status, 'post'), cmpGt(p.age, 50)), {
    why: 'With 1 to 3 positive nodes before menopause, current data suggest chemotherapy helps whatever the score says.',
    need: 'menopausal status and age',
  })
}

// Stated by the clinician, never worked out from age, grade, size or other illness.
function chemotherapyStillOpen(p) {
  if (isUnknown(p.chemotherapy_decision)) return unsure('whether chemotherapy is still being decided')
  if (p.chemotherapy_decision === 'given') return no('Chemotherapy has already been given or decided.')
  if (p.chemotherapy_decision === 'ruled_out') return no('Chemotherapy has been ruled out, so the score would not change the plan.')
  return yes
}

function esr1DuringFirstTreatment(p, { today }) {
  if (isUnknown(p.on_ai_and_cdk46)) return unsure('whether the patient is on an aromatase inhibitor plus a CDK4/6 inhibitor')
  if (p.on_ai_and_cdk46 === false) return no('Applies only to an aromatase inhibitor plus a CDK4/6 inhibitor.')
  const months = monthsSince(p.first_treatment_start_date, today)
  if (months === null) return unsure('start date of the first treatment')
  return months >= ESR1_START_AFTER_MONTHS
    ? yes
    : no(`Starts after ${ESR1_START_AFTER_MONTHS} months on treatment. This patient is at ${months}.`)
}

// ── When a result on file can no longer be relied on ─────────────────────────
function receptorsComplete(result, p, { type }) {
  if (type.unfinished) return no('HER2 was 2+ and the follow-up ISH test was not done, so the cancer type is not settled.')
  const missing = [['er_status', 'ER'], ['pr_status', 'PR']].filter(([key]) => isUnknown(p[key])).map(([, label]) => label)
  if (type.her2 === null) missing.push('HER2')
  return missing.length ? unsure(`${missing.join(', ')} result`) : yes
}

function esr1StillCurrent(result, p, { today }) {
  if (result.value === 'mutation_found') return yes
  const months = monthsSince(result.date, today)
  if (months === null) return unsure('date of the last ESR1 test')
  return months < ESR1_REPEAT_AFTER_MONTHS
    ? yes
    : no(`Last done ${months} months ago. This mutation appears during treatment, so an old negative does not count.`)
}

function esr1AfterProgression(result) {
  if (result.value === 'mutation_found') return yes
  return when(result.afterProgression, {
    why: 'Done before the cancer progressed, so it cannot explain the progression.',
    need: 'dates of the ESR1 test and of the latest progression',
  })
}

function pi3kConfirmedOnTissue(result) {
  if (result.value === 'mutation_found') return yes
  if (isUnknown(result.sample)) return unsure('whether the PIK3CA, AKT1 and PTEN test used tissue or blood')
  return result.sample === 'blood' ? no('Negative in blood. A negative blood result should be confirmed on tissue.') : yes
}

// ── The table ────────────────────────────────────────────────────────────────
// field:  where the intake form stores the state of this test (null = ER, PR and HER2)
// asks:   extra questions the form shows when this row is in play
// who / open / stillCounts: the row's own conditions for checks 1, 2 and 4
// olderResult / alreadyOnFile: for tests whose answer also sits in the pathology fields
// resultDetails: extra facts about a result, such as its date or sample
// structured: how to find the same test in the structured molecular_tests history
export const TEST_TABLE = [
  {
    id: 'ROW-RECEPTORS',
    test: 'ER, PR and HER2',
    when: [S.NEW_DIAGNOSIS, S.AFTER_SURGERY],
    types: 'any',
    field: null,
    sample: 'Tumour tissue',
    decides: 'which type of breast cancer this is, and so every other test',
    stillCounts: receptorsComplete,
  },
  {
    id: 'ROW-RECEPTORS-NEW-TUMOUR',
    test: 'ER, PR and HER2 on the new tumour',
    when: [S.STARTING_TREATMENT],
    types: 'any',
    field: 'test_receptors_new_tumour',
    sample: 'Tissue from the new tumour',
    decides: 'whether the cancer has changed type since the first diagnosis',
    olderResult: (p, { type }) => (type.id ? 'Only the original tumour has been tested, and the type can change.' : null),
    stillCounts: receptorsComplete,
  },
  {
    id: 'ROW-HER2-LOW',
    test: 'HER2-low or ultralow reading',
    when: [S.PROGRESSED],
    types: [HR, TNBC],
    field: 'test_her2_low',
    sample: 'Tumour tissue, often the slide already on file',
    decides: 'whether trastuzumab deruxtecan is an option',
    alreadyOnFile: (p) => (['low', 'ultralow'].includes(p.her2_status) ? p.her2_status : null),
  },
  {
    id: 'ROW-BRCA-EARLY',
    test: 'Inherited BRCA1/2',
    when: [S.NEW_DIAGNOSIS, S.AFTER_SURGERY],
    types: 'any',
    field: 'test_brca',
    asks: ['family_history_breast_ovarian', 'ancestry_high_risk_founder', 'personal_history_prior_breast_ca'],
    sample: 'Blood or saliva. A tumour test does not replace it',
    decides: 'whether olaparib after surgery is an option, and the risk to relatives',
    who: inheritedTestAtDiagnosis,
    structured: { testIds: ['germline_brca', 'germline_panel'] },
  },
  {
    id: 'ROW-BRCA-METASTATIC',
    test: 'Inherited BRCA1/2',
    when: METASTATIC,
    types: [HR, TNBC],
    field: 'test_brca',
    sample: 'Blood or saliva. A tumour test does not replace it',
    decides: 'whether olaparib or talazoparib is an option',
    structured: { testIds: ['germline_brca', 'germline_panel'] },
  },
  {
    id: 'ROW-RECURRENCE-SCORE',
    test: 'Recurrence score',
    note: 'Oncotype DX and similar',
    when: [S.AFTER_SURGERY],
    types: [HR],
    field: 'test_recurrence',
    asks: ['node_status', 'menopausal_status', 'chemotherapy_decision'],
    sample: 'Tumour tissue',
    decides: 'whether to add chemotherapy to hormone therapy',
    notCovered: (p) => (p.setting === 'locally_advanced' ? 'Recurrence scores in locally advanced cancer are not covered yet.' : null),
    who: recurrenceScoreFits,
    open: chemotherapyStillOpen,
    detail: 'RECURRENCE_ASSAYS',
    structured: {
      testIds: ['oncotype_dx', 'prosigna', 'mammaprint', 'endopredict'],
      legacyField: 'recurrence_assay_ordered',
    },
  },
  {
    id: 'ROW-BCI',
    test: 'Breast Cancer Index',
    when: [S.FINISHING_HORMONES],
    types: [HR],
    field: 'test_bci',
    asks: ['node_status'],
    sample: 'Tumour tissue',
    decides: 'whether to stop or continue hormone therapy after 5 years',
    who: (p) => when(cmpIn(p.node_status, ['negative', 'micrometastasis', '1_to_3']), {
      why: 'Supported for 0 to 3 positive nodes only.',
      need: 'number of positive lymph nodes',
    }),
    structured: { testIds: ['bci'], legacyField: 'recurrence_assay_ordered' },
  },
  {
    id: 'ROW-PDL1',
    test: 'PD-L1',
    when: [S.STARTING_TREATMENT],
    types: [TNBC],
    field: 'test_pdl1',
    sample: 'Tumour tissue',
    decides: 'whether pembrolizumab with chemotherapy is an option',
    structured: { testIds: ['pdl1'] },
  },
  {
    id: 'ROW-ESR1-ON-TREATMENT',
    test: 'ESR1 in blood',
    when: [S.ON_FIRST_TREATMENT],
    types: [HR],
    field: 'test_esr1',
    asks: ['on_ai_and_cdk46', 'first_treatment_start_date', 'esr1_test_date'],
    sample: 'Blood',
    decides: 'whether camizestrant is an option before scans show progression',
    who: esr1DuringFirstTreatment,
    resultDetails: (p) => ({ date: p.esr1_test_date, afterProgression: onOrAfter(p.esr1_test_date, p.latest_progression_date) }),
    stillCounts: esr1StillCurrent,
    structured: { testIds: ['esr1'], analytes: ['ESR1'], legacyField: 'esr1_tested_this_progression' },
  },
  {
    id: 'ROW-ESR1-PROGRESSED',
    test: 'ESR1 in blood',
    when: [S.PROGRESSED],
    types: [HR],
    field: 'test_esr1',
    asks: ['prior_endocrine_agent', 'esr1_test_date', 'latest_progression_date'],
    sample: 'Blood',
    decides: 'whether elacestrant, imlunestrant or vepdegestrant is an option',
    who: (p) => when(cmpIn(p.prior_endocrine_agent, ['AI', 'SERD', 'tamoxifen']), {
      why: 'Applies only after hormone therapy.',
      need: 'past hormone therapy',
    }),
    resultDetails: (p) => ({ date: p.esr1_test_date, afterProgression: onOrAfter(p.esr1_test_date, p.latest_progression_date) }),
    stillCounts: esr1AfterProgression,
    structured: { testIds: ['esr1'], analytes: ['ESR1'], legacyField: 'esr1_tested_this_progression' },
  },
  {
    id: 'ROW-PI3K',
    test: 'PIK3CA, AKT1 and PTEN',
    when: [S.STARTING_TREATMENT, S.PROGRESSED],
    types: [HR],
    field: 'test_pi3k',
    asks: ['relapsed_on_endocrine', 'pi3k_sample'],
    sample: 'Tumour tissue, or blood with tissue as back-up',
    decides: 'whether inavolisib, capivasertib or alpelisib is an option',
    who: (p, { situation }) => (situation === S.PROGRESSED
      ? yes
      : when(cmpEq(p.relapsed_on_endocrine, true), {
        why: 'At the start of treatment this matters only if the cancer came back during or after hormone therapy.',
        need: 'whether the cancer came back during or after hormone therapy',
      })),
    resultDetails: (p) => ({ sample: p.pi3k_sample }),
    stillCounts: pi3kConfirmedOnTissue,
    structured: { testIds: [], analytes: ['PIK3CA', 'AKT1', 'PTEN'], legacyField: 'somatic_ngs_done' },
  },
  {
    id: 'ROW-BROAD-PANEL',
    test: 'Broad tumour DNA panel',
    note: 'MSI, TMB, NTRK and RET',
    when: METASTATIC,
    types: 'any',
    field: 'test_panel',
    sample: 'Tumour tissue',
    decides: 'whether a drug approved for any solid tumour is an option',
    structured: { testIds: ['somatic_ngs'], legacyField: 'somatic_ngs_done' },
  },
]

// Shown with the reason, never suggested.
export const NOT_YET_RECOMMENDED = [
  {
    id: 'ROW-MRD',
    test: 'Blood test for leftover cancer (MRD)',
    when: [S.AFTER_SURGERY, S.FINISHING_HORMONES],
    why: 'ASCO’s 2026 guideline on tumour DNA in blood does not endorse it for finding leftover cancer or watching for recurrence.',
  },
]
