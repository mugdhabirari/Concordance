import { describe, expect, it } from 'vitest'
import {
  HISTORY_SOURCE,
  PROGRESSION_STATUS,
  SPECIMEN_ADEQUACY,
  SPECIMEN_STATUS,
  SPECIMEN_TYPE,
  TEST_ADEQUACY,
  TEST_LIFECYCLE,
  TEST_RESULT_STATUS,
  canTransitionTestLifecycle,
  getCurrentProgression,
  getTestHistory,
  getTestsForProgression,
  getTestsForSpecimen,
  isTestActive,
  isTestResultAvailable,
  normalizeClinicalHistory,
  normalizeMolecularTest,
  normalizeProgressionEvent,
  normalizeSpecimen,
  testCoversAnalyte,
} from './clinicalHistory.js'
import { validateClinicalHistory } from './clinicalHistoryValidation.js'
import { validateLoadedEvidenceRegistry } from './kb.js'
import { createPatient, normalizePatient, UNKNOWN } from './patientModel.js'
import { evaluateSession } from '../engine/evaluate.js'
import { STATUS } from '../engine/status.js'

function structuredPatient() {
  return normalizePatient({
    progression_events: [
      {
        progression_event_id: 'progression-1',
        event_date: '2025-01-10',
        therapy_line: 1,
        progression_type: 'radiographic',
        sites: ['bone'],
        endocrine_progression: true,
        status: PROGRESSION_STATUS.HISTORICAL,
      },
      {
        progression_event_id: 'progression-2',
        event_date: '2026-02-15',
        therapy_line: 2,
        progression_type: 'radiographic',
        sites: ['liver'],
        endocrine_progression: true,
        status: PROGRESSION_STATUS.CURRENT,
      },
    ],
    current_progression_event_id: 'progression-2',
    specimens: [
      {
        specimen_id: 'specimen-1',
        collection_date: '2025-01-11',
        specimen_type: SPECIMEN_TYPE.TISSUE,
        anatomical_site: 'bone',
        disease_setting: 'metastatic',
        tissue_adequacy: SPECIMEN_ADEQUACY.ADEQUATE,
        archival_block_available: true,
        status: SPECIMEN_STATUS.AVAILABLE,
      },
      {
        specimen_id: 'specimen-2',
        collection_date: '2026-02-16',
        specimen_type: SPECIMEN_TYPE.PLASMA,
        anatomical_site: null,
        disease_setting: 'metastatic',
        tissue_adequacy: SPECIMEN_ADEQUACY.INSUFFICIENT,
        archival_block_available: false,
        status: SPECIMEN_STATUS.AVAILABLE,
      },
    ],
    molecular_tests: [
      {
        molecular_test_id: 'test-prior',
        test_id: 'somatic_ngs',
        order_date: '2025-01-10',
        collection_date: '2025-01-11',
        result_date: '2025-01-20',
        lifecycle_status: TEST_LIFECYCLE.RESULTED,
        specimen_id: 'specimen-1',
        progression_event_id: 'progression-1',
        modality: 'TISSUE',
        analytes: ['ESR1'],
        panel_version: 'panel-v1',
        adequacy_status: TEST_ADEQUACY.ADEQUATE,
        result_status: TEST_RESULT_STATUS.AVAILABLE,
        coverage: {
          analytes: ['ESR1', 'PIK3CA', 'AKT1', 'PTEN'],
          includes_msi: true,
          includes_tmb: true,
          includes_rna_fusions: false,
        },
        specimen_required: true,
      },
      {
        molecular_test_id: 'test-current',
        test_id: 'somatic_ngs',
        order_date: '2026-02-15',
        collection_date: '2026-02-16',
        result_date: null,
        lifecycle_status: TEST_LIFECYCLE.ORDERED,
        specimen_id: 'specimen-2',
        progression_event_id: 'progression-2',
        modality: 'CTDNA',
        analytes: null,
        panel_version: null,
        adequacy_status: TEST_ADEQUACY.UNKNOWN,
        result_status: TEST_RESULT_STATUS.UNKNOWN,
        coverage: null,
        specimen_required: true,
      },
    ],
  })
}

function validationCodes(result, kind = 'errors') {
  return result[kind].map((entry) => entry.code)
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

describe('CON-014 — progression, specimen, and molecular-test histories', () => {
  it('preserves multiple progression events and identifies the explicit current event', () => {
    const patient = structuredPatient()
    expect(patient.progression_events).toHaveLength(2)
    expect(getCurrentProgression(patient)).toEqual(expect.objectContaining({
      progression_event_id: 'progression-2',
      status: PROGRESSION_STATUS.CURRENT,
    }))
  })

  it('keeps prior-progression and current-progression tests distinguishable', () => {
    const patient = structuredPatient()
    expect(getTestsForProgression(patient, 'progression-1').map((test) => test.molecular_test_id))
      .toEqual(['test-prior'])
    expect(getTestsForProgression(patient, 'progression-2').map((test) => test.molecular_test_id))
      .toEqual(['test-current'])
    expect(getTestHistory(patient, 'somatic_ngs')).toHaveLength(2)
  })

  it('preserves multiple specimens with separate adequacy states', () => {
    const patient = structuredPatient()
    expect(patient.specimens).toHaveLength(2)
    expect(patient.specimens.map((specimen) => specimen.tissue_adequacy))
      .toEqual([SPECIMEN_ADEQUACY.ADEQUATE, SPECIMEN_ADEQUACY.INSUFFICIENT])
  })

  it('links test history to specific specimens', () => {
    const patient = structuredPatient()
    expect(getTestsForSpecimen(patient, 'specimen-1')[0].molecular_test_id).toBe('test-prior')
    expect(getTestsForSpecimen(patient, 'specimen-2')[0].molecular_test_id).toBe('test-current')
  })

  it('supports the complete nonterminal lifecycle path', () => {
    const path = [
      TEST_LIFECYCLE.NOT_ORDERED,
      TEST_LIFECYCLE.ORDERED,
      TEST_LIFECYCLE.SPECIMEN_PENDING,
      TEST_LIFECYCLE.COLLECTED,
      TEST_LIFECYCLE.PROCESSING,
      TEST_LIFECYCLE.RESULTED,
    ]
    for (let index = 0; index < path.length - 1; index += 1) {
      expect(canTransitionTestLifecycle(path[index], path[index + 1])).toBe(true)
    }
    expect(canTransitionTestLifecycle(TEST_LIFECYCLE.RESULTED, TEST_LIFECYCLE.PROCESSING))
      .toBe(false)
  })

  it.each([
    TEST_LIFECYCLE.FAILED,
    TEST_LIFECYCLE.CANCELLED,
    TEST_LIFECYCLE.INSUFFICIENT,
  ])('treats %s as terminal, inactive, and without an available result', (lifecycleStatus) => {
    const test = normalizeMolecularTest({
      lifecycle_status: lifecycleStatus,
      result_status: TEST_RESULT_STATUS.NO_RESULT,
    })
    expect(isTestActive(test)).toBe(false)
    expect(isTestResultAvailable(test)).toBe(false)
    expect(canTransitionTestLifecycle(lifecycleStatus, TEST_LIFECYCLE.PROCESSING)).toBe(false)
  })

  it('distinguishes an active order from an available result', () => {
    const ordered = structuredPatient().molecular_tests[1]
    const resulted = structuredPatient().molecular_tests[0]
    expect(isTestActive(ordered)).toBe(true)
    expect(isTestResultAvailable(ordered)).toBe(false)
    expect(isTestActive(resulted)).toBe(false)
    expect(isTestResultAvailable(resulted)).toBe(true)
  })

  it('does not treat RESULTED alone as proof that a result is available', () => {
    const test = normalizeMolecularTest({
      lifecycle_status: TEST_LIFECYCLE.RESULTED,
      result_date: '2026-01-01',
      result_status: TEST_RESULT_STATUS.UNKNOWN,
    })
    expect(isTestResultAvailable(test)).toBe(false)
  })

  it('reports explicit panel coverage, absence, and unknown coverage separately', () => {
    const covered = structuredPatient().molecular_tests[0]
    expect(testCoversAnalyte(covered, 'pik3ca')).toBe(true)
    expect(testCoversAnalyte(covered, 'BRCA1')).toBe(false)
    expect(testCoversAnalyte(covered, 'MSI')).toBe(true)
    expect(testCoversAnalyte(covered, 'RNA_FUSIONS')).toBe(false)
    expect(testCoversAnalyte({ coverage: null }, 'ESR1')).toBeNull()
  })
})

describe('CON-014 — structured history validation', () => {
  it('accepts a consistent multi-event, multi-specimen history', () => {
    expect(validateClinicalHistory(structuredPatient())).toEqual({
      valid: true,
      errors: [],
      warnings: [],
    })
  })

  it('detects duplicate progression, specimen, and molecular-test IDs', () => {
    const patient = structuredPatient()
    patient.progression_events.push({ ...patient.progression_events[0] })
    patient.specimens.push({ ...patient.specimens[0] })
    patient.molecular_tests.push({ ...patient.molecular_tests[0] })
    const duplicates = validateClinicalHistory(patient).errors
      .filter((error) => error.code === 'DUPLICATE_RECORD_ID')
    expect(duplicates.map((error) => error.entity_type).sort()).toEqual([
      'molecular_test',
      'progression_event',
      'specimen',
    ])
  })

  it('detects missing current, progression, and specimen references', () => {
    const patient = structuredPatient()
    patient.current_progression_event_id = 'missing-current'
    patient.molecular_tests[0].progression_event_id = 'missing-progression'
    patient.molecular_tests[0].specimen_id = 'missing-specimen'
    const codes = validationCodes(validateClinicalHistory(patient))
    expect(codes).toContain('MISSING_CURRENT_PROGRESSION_REFERENCE')
    expect(codes).toContain('MISSING_PROGRESSION_REFERENCE')
    expect(codes).toContain('MISSING_SPECIMEN_REFERENCE')
  })

  it('detects invalid lifecycle and specimen-adequacy values', () => {
    const patient = structuredPatient()
    patient.molecular_tests[0].lifecycle_status = 'COMPLETE'
    patient.specimens[0].tissue_adequacy = 'PERFECT'
    const codes = validationCodes(validateClinicalHistory(patient))
    expect(codes).toContain('INVALID_LIFECYCLE_STATUS')
    expect(codes).toContain('INVALID_SPECIMEN_ADEQUACY')
  })

  it('returns structured errors for malformed records instead of throwing', () => {
    const patient = structuredPatient()
    patient.progression_events.push(null)
    patient.specimens.push('not-a-record')
    patient.molecular_tests.push([])
    const result = validateClinicalHistory(patient)
    expect(result.valid).toBe(false)
    expect(result.errors.filter((error) => error.code === 'INVALID_RECORD')).toHaveLength(3)
  })

  it('detects result dates before order and collection dates', () => {
    const patient = structuredPatient()
    Object.assign(patient.molecular_tests[0], {
      order_date: '2026-01-10',
      collection_date: '2026-01-11',
      result_date: '2026-01-09',
    })
    const codes = validationCodes(validateClinicalHistory(patient))
    expect(codes).toContain('RESULT_BEFORE_ORDER')
    expect(codes).toContain('RESULT_BEFORE_COLLECTION')
  })

  it('errors on logically invalid pre-order collection and otherwise requests review', () => {
    const invalid = structuredPatient()
    Object.assign(invalid.molecular_tests[0], {
      order_date: '2026-01-10',
      collection_date: '2026-01-09',
      result_date: '2026-01-11',
      preorder_collection_valid: false,
    })
    expect(validationCodes(validateClinicalHistory(invalid))).toContain('COLLECTION_BEFORE_ORDER')

    invalid.molecular_tests[0].preorder_collection_valid = null
    const review = validateClinicalHistory(invalid)
    expect(review.valid).toBe(true)
    expect(validationCodes(review, 'warnings')).toContain('PREORDER_COLLECTION_REQUIRES_REVIEW')
  })

  it('detects RESULTED tests without result dates and specimen-dependent tests without specimens', () => {
    const patient = structuredPatient()
    patient.molecular_tests[0].result_date = null
    patient.molecular_tests[0].specimen_id = null
    const codes = validationCodes(validateClinicalHistory(patient))
    expect(codes).toContain('RESULTED_WITHOUT_RESULT_DATE')
    expect(codes).toContain('SPECIMEN_REFERENCE_REQUIRED')
  })

  it('detects duplicate analytes and invalid panel coverage', () => {
    const patient = structuredPatient()
    patient.molecular_tests[0].analytes = ['ESR1', 'esr1']
    patient.molecular_tests[0].coverage = {
      analytes: 'PIK3CA',
      includes_msi: 'yes',
    }
    const codes = validationCodes(validateClinicalHistory(patient))
    expect(codes).toContain('DUPLICATE_ANALYTE')
    expect(codes).toContain('INVALID_ANALYTE_LIST')
    expect(codes).toContain('INVALID_PANEL_COVERAGE')
  })

  it('detects contradictory lifecycle, adequacy, and result states', () => {
    const patient = structuredPatient()
    patient.molecular_tests[0].adequacy_status = TEST_ADEQUACY.INSUFFICIENT
    patient.molecular_tests[0].result_status = TEST_RESULT_STATUS.NO_RESULT
    const codes = validationCodes(validateClinicalHistory(patient))
    expect(codes).toContain('CONTRADICTORY_LIFECYCLE_ADEQUACY')
    expect(codes).toContain('CONTRADICTORY_LIFECYCLE_RESULT')
  })

  it('does not mutate records while validating them', () => {
    const patient = structuredPatient()
    const before = JSON.stringify(patient)
    validateClinicalHistory(patient)
    expect(JSON.stringify(patient)).toBe(before)
  })
})

describe('CON-015 — structured authority and legacy conflict policy', () => {
  it('marks supplied structured arrays as authoritative, including explicit empty arrays', () => {
    const history = normalizeClinicalHistory({
      progressing_on_endocrine_therapy: true,
      specimen_type: 'core_biopsy',
      esr1_tested_this_progression: true,
      progression_events: [],
      specimens: [],
      molecular_tests: [],
    })
    expect(history.clinical_history_sources).toEqual({
      progression_events: HISTORY_SOURCE.STRUCTURED,
      specimens: HISTORY_SOURCE.STRUCTURED,
      molecular_tests: HISTORY_SOURCE.STRUCTURED,
    })
    expect(history.progression_events).toEqual([])
    expect(history.specimens).toEqual([])
    expect(history.molecular_tests).toEqual([])
  })

  it('marks legacy derivation as fallback-only and keeps normalization idempotent', () => {
    const normalized = normalizePatient({
      specimen_type: 'core_biopsy',
      somatic_ngs_done: 'tissue',
    })
    expect(normalized.clinical_history_sources).toEqual({
      progression_events: HISTORY_SOURCE.ABSENT,
      specimens: HISTORY_SOURCE.LEGACY_DERIVED,
      molecular_tests: HISTORY_SOURCE.LEGACY_DERIVED,
    })
    expect(normalizePatient(normalized).clinical_history_sources)
      .toEqual(normalized.clinical_history_sources)
  })

  it('does not fall back when a structured collection is present but invalid', () => {
    const patient = normalizePatient({
      specimen_type: 'core_biopsy',
      specimens: null,
    })
    expect(patient.specimens).toEqual([])
    expect(patient.clinical_history_sources.specimens).toBe(HISTORY_SOURCE.INVALID)
    const result = validateClinicalHistory(patient)
    expect(validationCodes(result)).toContain('INVALID_STRUCTURED_HISTORY')
    expect(patient.specimens).toEqual([])
  })

  it('warns when a legacy progression boolean contradicts the structured current event', () => {
    const patient = structuredPatient()
    patient.progressing_on_endocrine_therapy = false
    const result = validateClinicalHistory(patient)
    expect(result.warnings).toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'progressing_on_endocrine_therapy',
      structured_collection: 'progression_events',
    }))
  })

  it('does not report a conflict for legacy false with authoritative empty progression history', () => {
    const patient = normalizePatient({
      progressing_on_endocrine_therapy: false,
      progression_events: [],
    })
    expect(validateClinicalHistory(patient).warnings).not.toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'progressing_on_endocrine_therapy',
    }))
  })

  it('warns rather than fabricating an ESR1 link when legacy true meets empty structured history', () => {
    const patient = normalizePatient({
      esr1_tested_this_progression: true,
      progression_events: [{
        progression_event_id: 'progression-current',
        event_date: '2026-04-01',
        endocrine_progression: true,
        status: PROGRESSION_STATUS.CURRENT,
      }],
      current_progression_event_id: 'progression-current',
      molecular_tests: [],
    })
    expect(patient.molecular_tests).toEqual([])
    const result = validateClinicalHistory(patient)
    expect(result.warnings).toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'esr1_tested_this_progression',
      structured_collection: 'molecular_tests',
    }))
  })

  it('warns when legacy false contradicts a current-progression structured ESR1 record', () => {
    const patient = normalizePatient({
      esr1_tested_this_progression: false,
      progression_events: [{
        progression_event_id: 'progression-current',
        event_date: '2026-04-01',
        endocrine_progression: true,
        status: PROGRESSION_STATUS.CURRENT,
      }],
      current_progression_event_id: 'progression-current',
      molecular_tests: [{
        molecular_test_id: 'esr1-current',
        test_id: 'esr1',
        progression_event_id: 'progression-current',
        result_date: '2026-04-08',
        lifecycle_status: TEST_LIFECYCLE.RESULTED,
        adequacy_status: TEST_ADEQUACY.ADEQUATE,
        result_status: TEST_RESULT_STATUS.AVAILABLE,
      }],
    })
    expect(validateClinicalHistory(patient).warnings).toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'esr1_tested_this_progression',
    }))
  })

  it('does not equate an ESR1 order with a completed current-progression test', () => {
    const patient = normalizePatient({
      esr1_tested_this_progression: false,
      progression_events: [{
        progression_event_id: 'progression-current',
        event_date: '2026-04-01',
        endocrine_progression: true,
        status: PROGRESSION_STATUS.CURRENT,
      }],
      current_progression_event_id: 'progression-current',
      molecular_tests: [{
        molecular_test_id: 'esr1-current',
        test_id: 'esr1',
        progression_event_id: 'progression-current',
        lifecycle_status: TEST_LIFECYCLE.ORDERED,
        adequacy_status: TEST_ADEQUACY.UNKNOWN,
        result_status: TEST_RESULT_STATUS.UNKNOWN,
      }],
    })
    expect(validateClinicalHistory(patient).warnings).not.toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'esr1_tested_this_progression',
    }))
  })

  it('does not equate an ordered somatic panel with legacy somatic-NGS done', () => {
    const ordered = normalizePatient({
      somatic_ngs_done: 'tissue',
      molecular_tests: [{
        molecular_test_id: 'ngs-ordered',
        test_id: 'somatic_ngs',
        modality: 'TISSUE',
        lifecycle_status: TEST_LIFECYCLE.ORDERED,
        adequacy_status: TEST_ADEQUACY.UNKNOWN,
        result_status: TEST_RESULT_STATUS.UNKNOWN,
      }],
    })
    expect(validateClinicalHistory(ordered).warnings).toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'somatic_ngs_done',
    }))

    const resulted = normalizePatient({
      somatic_ngs_done: 'tissue',
      molecular_tests: [{
        molecular_test_id: 'ngs-resulted',
        test_id: 'somatic_ngs',
        modality: 'TISSUE',
        result_date: '2026-04-08',
        lifecycle_status: TEST_LIFECYCLE.RESULTED,
        adequacy_status: TEST_ADEQUACY.ADEQUATE,
        result_status: TEST_RESULT_STATUS.AVAILABLE,
      }],
    })
    expect(validateClinicalHistory(resulted).warnings).not.toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_CONFLICT',
      legacy_field: 'somatic_ngs_done',
    }))
  })

  it('rejects stale provenance that labels structured records absent or legacy-derived', () => {
    const patient = structuredPatient()
    patient.clinical_history_sources.progression_events = HISTORY_SOURCE.ABSENT
    patient.clinical_history_sources.specimens = HISTORY_SOURCE.LEGACY_DERIVED
    const result = validateClinicalHistory(patient)
    expect(result.errors.filter((error) => error.code === 'HISTORY_SOURCE_MISMATCH'))
      .toHaveLength(2)
  })

  it('warns when global legacy specimen data cannot map safely to multiple specimens', () => {
    const patient = structuredPatient()
    patient.specimen_type = 'core_biopsy'
    expect(validateClinicalHistory(patient).warnings).toContainEqual(expect.objectContaining({
      code: 'LEGACY_STRUCTURED_AMBIGUITY',
      legacy_fields: ['specimen_type'],
      structured_collection: 'specimens',
    }))
  })

  it('keeps legacy-derived true records unlinked and explicitly uncertain', () => {
    const patient = normalizePatient({ esr1_tested_this_progression: true })
    expect(patient.clinical_history_sources.molecular_tests)
      .toBe(HISTORY_SOURCE.LEGACY_DERIVED)
    expect(patient.molecular_tests).toEqual([
      expect.objectContaining({
        molecular_test_id: null,
        progression_event_id: null,
        specimen_id: null,
        order_date: null,
        collection_date: null,
        result_date: null,
        lifecycle_status: TEST_LIFECYCLE.UNKNOWN,
        legacy_derived: true,
      }),
    ])
  })
})

describe('CON-014 — legacy normalization and compatibility', () => {
  it('normalizes missing structured collections to empty arrays', () => {
    const history = normalizeClinicalHistory({})
    expect(history.progression_events).toEqual([])
    expect(history.specimens).toEqual([])
    expect(history.molecular_tests).toEqual([])
  })

  it('preserves the legacy progression boolean without inventing an event or identifier', () => {
    const patient = normalizePatient({
      progressing_on_endocrine_therapy: true,
      current_line_of_therapy: 2,
    })
    expect(patient.progressing_on_endocrine_therapy).toBe(true)
    expect(patient.progression_events).toEqual([])
    expect(patient.current_progression_event_id).toBeNull()
  })

  it('creates a traceable legacy-derived specimen only from recorded specimen fields', () => {
    const patient = normalizePatient({
      specimen_type: 'core_biopsy',
      specimen_date: '2025-03-04',
      tissue_adequacy: 'limited',
      archival_block_available: true,
    })
    expect(patient.specimens).toEqual([
      expect.objectContaining({
        specimen_id: null,
        collection_date: '2025-03-04',
        specimen_type: SPECIMEN_TYPE.TISSUE,
        tissue_adequacy: SPECIMEN_ADEQUACY.LIMITED,
        archival_block_available: true,
        legacy_derived: true,
      }),
    ])
  })

  it('creates conservative legacy-derived test records without fabricated dates or IDs', () => {
    const patient = normalizePatient({
      recurrence_assay_ordered: 'oncotype_dx',
      somatic_ngs_done: 'both',
      somatic_ngs_date: '2025-05-06',
      esr1_tested_this_progression: true,
    })
    expect(patient.molecular_tests).toHaveLength(4)
    expect(patient.molecular_tests[0]).toEqual(expect.objectContaining({
      molecular_test_id: null,
      test_id: 'oncotype_dx',
      lifecycle_status: TEST_LIFECYCLE.ORDERED,
      order_date: null,
      result_date: null,
      legacy_derived: true,
    }))
    expect(patient.molecular_tests.filter((test) => test.test_id === 'somatic_ngs'))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ modality: 'TISSUE', legacy_recorded_date: '2025-05-06' }),
        expect.objectContaining({ modality: 'CTDNA', legacy_recorded_date: '2025-05-06' }),
      ]))
    expect(patient.molecular_tests.find((test) => test.test_id === 'esr1').analytes)
      .toEqual(['ESR1'])
  })

  it('treats an explicitly supplied structured collection as authoritative', () => {
    const patient = normalizePatient({
      specimen_type: 'core_biopsy',
      somatic_ngs_done: 'tissue',
      specimens: [],
      molecular_tests: [],
    })
    expect(patient.specimens).toEqual([])
    expect(patient.molecular_tests).toEqual([])
  })

  it('uses null or UNKNOWN rather than false, dates, identifiers, or analyte claims as defaults', () => {
    const event = normalizeProgressionEvent({})
    const specimen = normalizeSpecimen({})
    const test = normalizeMolecularTest({})
    expect(event).toEqual(expect.objectContaining({
      progression_event_id: null,
      event_date: null,
      endocrine_progression: null,
      status: PROGRESSION_STATUS.UNKNOWN,
    }))
    expect(specimen).toEqual(expect.objectContaining({
      specimen_id: null,
      collection_date: null,
      archival_block_available: null,
      tissue_adequacy: SPECIMEN_ADEQUACY.UNKNOWN,
    }))
    expect(test).toEqual(expect.objectContaining({
      molecular_test_id: null,
      order_date: null,
      result_date: null,
      analytes: null,
      lifecycle_status: TEST_LIFECYCLE.UNKNOWN,
      result_status: TEST_RESULT_STATUS.UNKNOWN,
    }))
    expect(createPatient().progressing_on_endocrine_therapy).toBe(UNKNOWN)
  })
})

describe('CON-014 — unchanged decision behavior', () => {
  const today = new Date('2026-08-05')

  it('keeps D1 output unchanged when structured history is present', () => {
    const legacyOnly = evaluateSession(d1Patient(), { today })
    const withHistory = evaluateSession(d1Patient({
      progression_events: structuredPatient().progression_events,
      current_progression_event_id: 'progression-2',
      specimens: structuredPatient().specimens,
      molecular_tests: structuredPatient().molecular_tests,
    }), { today })
    const d1Of = (session) => session.decisions.find((decision) => decision.decision_id === 'D1')
    const exceptD5 = (session) => session.decisions.filter((decision) => decision.decision_id !== 'D5')
    expect(d1Of(withHistory)).toEqual(d1Of(legacyOnly))
    expect(exceptD5(withHistory)).toEqual(exceptD5(legacyOnly))
    expect(withHistory.order_set).toEqual(legacyOnly.order_set)
    expect(withHistory.completeness_verdict).toEqual(legacyOnly.completeness_verdict)
    expect(d1Of(withHistory).decision_status).toBe(STATUS.PENDING)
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

  it('keeps the evidence registry valid', () => {
    expect(validateLoadedEvidenceRegistry().valid).toBe(true)
  })
})
