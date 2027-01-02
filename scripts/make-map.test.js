import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { CANCERS } from '../src/cancers/index.js'
import { createExamplePatient } from '../src/data/examplePatients.js'
import { evaluateSession } from '../src/engine/evaluate.js'
import { drawMap, MAPS, testsAt } from './make-map.mjs'

const saved = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

describe('the map on the GitHub page', () => {
  it.each(MAPS.map((map) => [map.file, map.options]))('%s matches the code (if not: npm run map)', (file, options) => {
    expect(saved(file)).toBe(drawMap(options))
  })

  it('shows every stop and every test of every cancer', () => {
    for (const { file } of MAPS) {
      const words = saved(file).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
      for (const cancer of CANCERS) {
        for (const label of Object.values(cancer.situationLabel)) expect(words).toContain(label)
        for (const row of cancer.table) expect(words).toContain(row.test)
      }
    }
  })

  it('leaves no stop without a test', () => {
    for (const cancer of CANCERS) {
      for (const step of Object.keys(cancer.situationLabel)) expect(testsAt(cancer.table, step).length).toBeGreaterThan(0)
    }
  })

  it('the patient followed on the map gets that answer in the app', () => {
    const patient = createExamplePatient('lung-two-genes')
    const panel = evaluateSession(patient).findings.find((finding) => finding.test === 'Ten-gene panel')
    expect(patient.lung_genes_reported).toEqual(['EGFR', 'ALK'])
    expect(patient.lung_treatment_status).toBe('not_started')
    expect(panel.verdict).toBe('REPEAT')
    expect(panel.reason.match(/ROS1|BRAF|KRAS|NTRK|MET|RET|ERBB2|NRG1/g)).toHaveLength(8)
  })
})
