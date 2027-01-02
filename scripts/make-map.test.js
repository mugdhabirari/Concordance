import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { CANCERS } from '../src/cancers/index.js'
import { createExamplePatient } from '../src/data/examplePatients.js'
import { evaluateSession } from '../src/engine/evaluate.js'
import { HAS, MISSING, SHOULD_HAVE } from './front-page.mjs'
import { PICTURES, testsAt } from './make-map.mjs'

const saved = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
const words = (file) => saved(file).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('the pictures on GitHub', () => {
  it.each(PICTURES.map((picture) => [picture.file, picture.draw]))('%s matches the code (if not: npm run map)', (file, draw) => {
    expect(saved(file)).toBe(draw())
  })

  it('the full map shows every stop and every test of every cancer', () => {
    for (const file of ['docs/map.svg', 'docs/map-phone.svg']) {
      for (const cancer of CANCERS) {
        for (const label of Object.values(cancer.situationLabel)) expect(words(file)).toContain(label)
        for (const row of cancer.table) expect(words(file)).toContain(row.test)
      }
    }
  })

  it('leaves no stop without a test', () => {
    for (const cancer of CANCERS) {
      for (const step of Object.keys(cancer.situationLabel)) expect(testsAt(cancer.table, step).length).toBeGreaterThan(0)
    }
  })

  it('the front-page patient gets the same answer in the app', () => {
    const session = evaluateSession(createExamplePatient('lung-two-genes'))
    const verdict = (test) => session.findings.find((finding) => finding.test === test)
    // Only these two tests are in play, so 10 genes and PD-L1 are everything the patient should have.
    expect(session.findings.map((finding) => finding.test).sort()).toEqual(['PD-L1', 'Ten-gene panel'])
    expect(verdict('PD-L1').verdict).toBe('DONE')
    expect(verdict('Ten-gene panel').verdict).toBe('REPEAT')
    expect(SHOULD_HAVE).toHaveLength(11)
    expect(HAS).toEqual(['EGFR', 'ALK', 'PD-L1'])
    for (const gene of MISSING) expect(verdict('Ten-gene panel').reason).toContain(gene)
  })

  it('the words in the front page match its picture', () => {
    const readme = saved('README.md')
    expect(readme).toContain(`Should have by now: ${SHOULD_HAVE.length} results. Has: ${HAS.length} results`)
    expect(readme).toContain(`Missing: ${MISSING.length} results`)
  })
})
