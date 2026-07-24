import { describe, it, expect } from 'vitest'
import { createPatient, FIELD_CATALOG, isUnknown } from './patientModel.js'
import { visibleFieldKeys, visibleGroups } from './intakeVisibility.js'

describe('T7 — intake: no pre-selected defaults', () => {
  it('every non-identity field is UNKNOWN on load', () => {
    const p = createPatient()
    const clinical = FIELD_CATALOG.filter((f) => !(f.displayOnly && f.type !== 'enum'))
    for (const f of clinical) expect(isUnknown(p[f.key])).toBe(true)
  })
})

describe('T7 — progressive disclosure', () => {
  it('before a confirmed diagnosis, only core routing fields show', () => {
    const keys = visibleFieldKeys(createPatient())
    expect(keys.has('setting')).toBe(true)
    expect(keys.has('er_status')).toBe(true)
    // decision-specific fields hidden until routing is known
    expect(keys.has('recurrence_assay_ordered')).toBe(false)
    expect(keys.has('esr1_tested_this_progression')).toBe(false)
    expect(keys.has('germline_testing_done')).toBe(false)
  })

  it('early-operable + confirmed diagnosis reveals the D1 domain (not the metastatic one)', () => {
    const keys = visibleFieldKeys(createPatient({ diagnosis_confirmed: true, setting: 'early_operable' }))
    expect(keys.has('histologic_grade')).toBe(true)
    expect(keys.has('recurrence_assay_ordered')).toBe(true)
    expect(keys.has('germline_testing_done')).toBe(true) // D2 applies in every setting
    expect(keys.has('esr1_tested_this_progression')).toBe(false) // metastatic-only
  })

  it('metastatic + confirmed diagnosis reveals the D3–D7 domain', () => {
    const keys = visibleFieldKeys(createPatient({ diagnosis_confirmed: true, setting: 'metastatic' }))
    expect(keys.has('her2_reassessed_for_low')).toBe(true)
    expect(keys.has('esr1_tested_this_progression')).toBe(true)
    expect(keys.has('pdl1_done')).toBe(true)
    expect(keys.has('recurrence_assay_ordered')).toBe(false) // early-only
  })

  it('subtype is never a field (it is derived)', () => {
    expect(FIELD_CATALOG.some((f) => f.key === 'subtype')).toBe(false)
    const groups = visibleGroups(createPatient({ diagnosis_confirmed: true, setting: 'metastatic' }))
    const allKeys = groups.flatMap((g) => g.fields.map((f) => f.key))
    expect(allKeys).not.toContain('subtype')
  })

  it('empty groups drop out', () => {
    const groups = visibleGroups(createPatient())
    for (const g of groups) expect(g.fields.length).toBeGreaterThan(0)
  })
})
