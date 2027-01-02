import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { CANCERS } from '../src/cancers/index.js'
import { DRIVER_GENES } from '../src/cancers/lung/fields.js'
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

  it('the app catches the report that the front page describes', () => {
    // The front page says Gene A to F. This is the real example behind it: 2 of 10 genes, "nothing found".
    const session = evaluateSession(createExamplePatient('lung-two-genes'))
    const panel = session.findings.find((finding) => finding.test === 'Ten-gene panel')
    expect(panel.verdict).toBe('REPEAT')
    const reported = createExamplePatient('lung-two-genes').lung_genes_reported
    expect(reported).toHaveLength(2)
    for (const gene of DRIVER_GENES.filter((name) => !reported.includes(name))) expect(panel.reason).toContain(gene)
  })

  it('the words in the front page match its picture', () => {
    const readme = saved('README.md')
    expect(readme).toContain(`Should have by now: ${SHOULD_HAVE.length} gene tests`)
    expect(readme).toContain(`Has: ${HAS.length} gene tests`)
    expect(readme).toContain(`Missing: ${MISSING.length} gene tests`)
  })

  it('the front page names no real gene and no cancer type', () => {
    const medical = [...DRIVER_GENES, 'HER2', 'PD-L1', 'BRCA', 'ESR1', 'PIK3CA', ...CANCERS.map((cancer) => cancer.id)]
    for (const file of ['README.md', 'docs/idea.svg', 'docs/idea-phone.svg', 'docs/logic.svg', 'docs/logic-phone.svg']) {
      for (const name of medical) expect(saved(file)).not.toMatch(new RegExp(`\\b${name}\\b`, 'i'))
    }
  })
})
