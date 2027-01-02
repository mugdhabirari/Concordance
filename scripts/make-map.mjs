// Draws the full map from the real trees and test tables, so the picture cannot say something
// the code does not, and saves it with the two front-page pictures. Run `npm run map` after
// changing a tree, a table or the evidence files. scripts/make-map.test.js fails while a saved
// picture is out of date.

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { SITUATION_LABEL as BREAST_STEPS } from '../src/cancers/breast/tree.js'
import { TEST_TABLE as BREAST_TABLE } from '../src/cancers/breast/testTable.js'
import { SITUATION_LABEL as LUNG_STEPS } from '../src/cancers/lung/tree.js'
import { TEST_TABLE as LUNG_TABLE } from '../src/cancers/lung/testTable.js'
import { drawIdea, drawLogic } from './front-page.mjs'

const root = new URL('../', import.meta.url)
const evidence = (name) => JSON.parse(readFileSync(new URL(`files/evidence/${name}.json`, root), 'utf8'))

// ── What the map says ────────────────────────────────────────────────────────
// Who a row is for, in words. A row for everyone needs none.
const FOR_WHOM = {
  HR_POS_HER2_NEG: 'hormone-positive',
  TNBC: 'triple-negative',
  'HR_POS_HER2_NEG,TNBC': 'HER2-negative',
  NON_SQUAMOUS: 'not squamous',
  'NON_SQUAMOUS,SQUAMOUS': 'squamous: NCCN case by case',
}

// The tests at one step. Rows that split one test by cancer type are shown as one line.
export function testsAt(table, step) {
  const types = new Map()
  for (const row of table.filter((item) => item.when.includes(step))) {
    types.set(row.test, [...(types.get(row.test) || []), ...(row.types === 'any' ? [] : row.types)])
  }
  return [...types].map(([test, list]) => {
    const key = list.join(',')
    if (key && !FOR_WHOM[key]) throw new Error(`No words for cancer type "${key}" on the map`)
    return { test, whom: FOR_WHOM[key] || null }
  })
}

const steps = (labels, table) => Object.entries(labels).map(([id, label]) => ({ label, tests: testsAt(table, id) }))

const LINES = [
  { id: 'breast', name: 'Breast cancer', type: 'Type comes from ER, PR and HER2', gap: 'Non-invasive cancer (DCIS) is not covered yet', path: 'src/cancers/breast', steps: steps(BREAST_STEPS, BREAST_TABLE) },
  { id: 'lung', name: 'Lung cancer, non-small cell', type: 'Type comes from how the cells look', gap: 'Small cell lung cancer is not covered yet', path: 'src/cancers/lung', steps: steps(LUNG_STEPS, LUNG_TABLE) },
]

const CHECKS = [
  { ask: 'Does the test apply to this patient?', exits: [['no', 'Not needed', 'quiet']] },
  { ask: 'Could it still change a decision?', exits: [['no', 'Not needed', 'quiet']] },
  { ask: 'Is there a result?', exits: [['no', 'Missing', 'bad'], ['ordered', 'Waiting', 'wait']] },
  { ask: 'Can that result still be relied on?', exits: [['no', 'Repeat or finish', 'warn'], ['yes', 'Done', 'good']] },
]

// The worked example is the app's own "lung-two-genes" patient. The test checks its answer.
const EXAMPLE = {
  title: 'Follow one patient',
  who: 'Lung, metastatic, not treated yet. Ten-gene panel:',
  answers: [
    'Yes. The cancer is metastatic.',
    'Yes. Treatment has not started.',
    'Yes. A report is on file and found nothing.',
    'No. It covers only EGFR and ALK, so eight genes are still missing.',
  ],
}

// Test -> rule -> claim -> source, counting only what the tables use today.
function evidenceChain() {
  const rules = evidence('rules').filter((rule) => !rule.retired && rule.decision_id === 'TEST_TABLE')
  const claimIds = new Set(rules.flatMap((rule) => rule.supporting_claim_ids))
  const sourceIds = new Set(evidence('claims').filter((claim) => claimIds.has(claim.claim_id)).flatMap((claim) => claim.source_ids))
  return ['Test', `${rules.length} rules`, `${claimIds.size} claims`, `${sourceIds.size} sources`]
}

// ── Drawing ──────────────────────────────────────────────────────────────────
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const text = (x, y, words, cls, extra = '') => `<text x="${x}" y="${y}" class="${cls}"${extra}>${esc(words)}</text>`

// Widths are estimated on the wide side, because each reader's own font is used.
function wrap(words, width, perLetter) {
  const lines = ['']
  for (const word of words.split(' ')) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word
    if (next.length * perLetter > width && lines.at(-1)) lines.push(word)
    else lines[lines.length - 1] = next
  }
  return lines
}

const STYLE = `
svg{--bg:#f5f8fb;--edge:#d5dde6;--ink:#17212f;--soft:#566373;--breast:#b02a68;--lung:#17699e;--bad:#b3261e;--warn:#8a5200;--good:#1d7347;--wait:#3f5f8a;--quiet:#5d6875}
@media (prefers-color-scheme:dark){svg{--bg:#131a24;--edge:#2c3746;--ink:#e9eef5;--soft:#a5b1c0;--breast:#f286b4;--lung:#6fbdf0;--bad:#ff9c93;--warn:#f0b969;--good:#74d3a0;--wait:#a3c1ec;--quiet:#b0bac7}}
text{font-family:"Avenir Next",Avenir,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;fill:var(--ink);font-size:14px}
.head{font-size:22px;font-weight:600}.name{font-size:19px;font-weight:600}.step{font-size:15px;font-weight:600}
.soft,.whom{fill:var(--soft);font-size:13px}.path{fill:var(--soft);font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.track{fill:none;stroke-width:6;stroke-linejoin:round}.branch{fill:none;stroke:var(--soft);stroke-width:1.5}
.stop{fill:var(--bg);stroke-width:3.5}.meet{fill:var(--bg);stroke:var(--ink);stroke-width:3}
.breast{stroke:var(--breast)}.lung{stroke:var(--lung)}.t-breast{fill:var(--breast)}.t-lung{fill:var(--lung)}
.tag{fill:none;stroke-width:1.5}.tag-t{font-weight:600;font-size:13.5px}
${['bad', 'warn', 'good', 'wait', 'quiet'].map((tone) => `.g-${tone}{stroke:var(--${tone})}.w-${tone}{fill:var(--${tone})}`).join('')}
`.trim()

export function drawMap({ phone = false } = {}) {
  const width = phone ? 430 : 840
  const out = []
  const tracks = [] // drawn first, under everything else
  const X = phone ? { breast: 30, lung: 42, words: { breast: 68, lung: 68 } } : { breast: 40, lung: 452, words: { breast: 68, lung: 480 } }
  const room = phone ? width - 68 - 20 : 340

  const tag = (x, y, words, tone) => {
    const w = Math.round(words.length * 7.8 + 24)
    out.push(`<rect x="${x}" y="${y - 17}" width="${w}" height="25" rx="12.5" class="tag g-${tone}"/>`, text(x + w / 2, y, words, `tag-t w-${tone}`, ' text-anchor="middle"'))
    return x + w
  }

  // The question the whole map answers
  let y = 46
  const question = 'Should this patient have this test result by now, and do they?'
  for (const line of wrap(question, width - 48, 11.4)) { out.push(text(24, y, line, 'head')); y += 29 }

  // First stop: which cancer
  const startY = y + 32
  out.push(text(phone ? X.words.breast : 24, startY - 22, 'Which cancer?', 'step'))
  const stubFrom = phone ? 60 : X.lung - 12
  const stubTo = phone ? 250 : 640
  tracks.push(`<path d="M${stubFrom} ${startY}H${stubTo}" class="branch" stroke-dasharray="5 5"/>`, `<path d="M${stubTo} ${startY - 7}v14" class="branch"/>`)
  out.push(text(stubTo + 12, startY - 3, 'Another cancer:', 'soft'), text(stubTo + 12, startY + 14, 'says “not covered”', 'soft'))

  // One line per cancer, one stop per step
  const columnTop = startY + 56
  const bottoms = {}
  let cursor = columnTop
  for (const line of LINES) {
    const x = X.words[line.id]
    let at = phone ? cursor : columnTop
    out.push(text(x, at, line.name, `name t-${line.id}`), text(x, at + 21, line.type, 'soft'), text(x, at + 39, line.gap, 'soft'), text(x, at + 58, line.path, 'path'))
    at += 98
    for (const step of line.steps) {
      const label = wrap(step.label, room, 8)
      out.push(`<circle cx="${X[line.id]}" cy="${at - 5}" r="8" class="stop ${line.id}"/>`)
      for (const words of label) { out.push(text(x, at, words, 'step')); at += 20 }
      for (const { test, whom } of step.tests) {
        out.push(`<text x="${x}" y="${at + 1}"><tspan>${esc(test)}</tspan>${whom ? `<tspan dx="9" class="whom">${esc(whom)}</tspan>` : ''}</text>`)
        at += 20
      }
      at += 20
    }
    bottoms[line.id] = at
    cursor = at + 26
  }

  // Both lines meet at the four checks
  const meetY = Math.max(bottoms.breast, bottoms.lung) + (phone ? 6 : 14)
  const pair = { breast: phone ? 30 : 40, lung: phone ? 42 : 52 }
  const checksTop = meetY + 52
  const wordsX = phone ? 68 : 80
  out.push(text(wordsX, checksTop, 'The same four checks on every test', 'name'), text(wordsX, checksTop + 21, 'src/engine, shared by both cancers', 'path'))
  const exampleX = 452
  let row = checksTop + 64
  const stops = []
  CHECKS.forEach((check, index) => {
    stops.push(row)
    out.push(`<rect x="${pair.breast - 10}" y="${row - 15}" width="${pair.lung - pair.breast + 20}" height="20" rx="10" class="meet"/>`)
    out.push(text(wordsX, row, `${index + 1}. ${check.ask}`, 'step'))
    let tagX = wordsX + 18
    for (const [when, answer, tone] of check.exits) {
      out.push(text(tagX, row + 30, when, 'soft'))
      tagX = tag(tagX + when.length * 7 + 12, row + 30, answer, tone) + 20
    }
    if (!phone) {
      const answer = wrap(EXAMPLE.answers[index], 352, 7.4)
      answer.forEach((words, i) => out.push(text(exampleX + 16, row + i * 20, words, 'body')))
    }
    row += 76
  })
  if (!phone) {
    const top = checksTop - 28
    tracks.push(`<path d="M${exampleX} ${top + 8}V${row - 6}" class="track lung" style="stroke-width:3"/>`)
    out.push(text(exampleX + 16, checksTop, EXAMPLE.title, 'name t-lung'), text(exampleX + 16, checksTop + 21, EXAMPLE.who, 'soft'))
    tag(exampleX + 16, stops[3] + 48, 'Repeat or finish', 'warn')
  }
  const endY = row - 8
  tracks.push(`<path d="M${pair.breast - 8} ${endY}H${pair.lung + 8}" class="track" style="stroke:var(--ink);stroke-width:4"/>`)
  out.push(text(wordsX, endY + 5, 'Blank answer at any check', 'step'))
  tag(wordsX + 18, endY + 35, 'Can’t tell', 'quiet')
  out.push(text(wordsX, endY + 64, 'It names what is needed. A blank is never read as “no”.', 'soft'))

  // The tracks themselves
  const r = 18
  if (phone) {
    tracks.push(`<path d="M${X.breast} ${startY}V${endY}" class="track breast"/>`, `<path d="M${X.lung} ${startY}V${endY}" class="track lung"/>`)
  } else {
    tracks.push(
      `<path d="M${X.breast} ${startY}V${endY}" class="track breast"/>`,
      `<path d="M${X.breast} ${startY}H${X.lung - r}Q${X.lung} ${startY} ${X.lung} ${startY + r}V${meetY - r}Q${X.lung} ${meetY} ${X.lung - r} ${meetY}H${pair.lung + r}Q${pair.lung} ${meetY} ${pair.lung} ${meetY + r}V${endY}" class="track lung"/>`,
    )
  }
  out.push(phone
    ? `<rect x="${X.breast - 10}" y="${startY - 10}" width="32" height="20" rx="10" class="meet"/>`
    : `<circle cx="${X.breast}" cy="${startY}" r="10" class="meet"/>`)

  // The worked example goes underneath on a phone
  let below = endY + 122
  if (phone) {
    const top = below
    out.push(text(wordsX, below, EXAMPLE.title, 'name t-lung'))
    below += 22
    for (const words of wrap(EXAMPLE.who, room, 7)) { out.push(text(wordsX, below, words, 'soft')); below += 18 }
    below += 8
    EXAMPLE.answers.forEach((answer, index) => {
      for (const words of wrap(`${index + 1}. ${answer}`, room, 7.6)) { out.push(text(wordsX, below, words, 'body')); below += 20 }
      below += 4
    })
    below += 10
    tag(wordsX, below, 'Repeat or finish', 'warn')
    tracks.push(`<path d="M42 ${top - 14}V${below + 6}" class="track lung" style="stroke-width:3"/>`)
    below += 62
  }

  // Where every test comes from
  const counts = evidenceChain()
  out.push(text(24, below, 'Every test links to its source', 'name'), text(24, below + 21, 'files/evidence', 'path'))
  const gap = (width - 48) / counts.length
  const lineY = below + 52
  tracks.push(`<path d="M32 ${lineY}H${24 + gap * 3 + 8}" class="branch"/>`)
  counts.forEach((words, index) => {
    const cx = 32 + gap * index
    out.push(`<circle cx="${cx}" cy="${lineY}" r="6" class="stop" style="stroke:var(--soft);stroke-width:2.5"/>`, text(cx - 8, lineY + 27, words, 'body'))
  })
  const height = lineY + 54

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t">
<title id="t">Map of how Concordance decides which test results are missing</title>
<style>${STYLE}</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" style="fill:var(--bg);stroke:var(--edge)"/>
${tracks.join('\n')}
${out.join('\n')}
</svg>
`
}

export const PICTURES = [
  { file: 'docs/idea.svg', draw: () => drawIdea() },
  { file: 'docs/idea-phone.svg', draw: () => drawIdea({ phone: true }) },
  { file: 'docs/logic.svg', draw: () => drawLogic() },
  { file: 'docs/logic-phone.svg', draw: () => drawLogic({ phone: true }) },
  { file: 'docs/map.svg', draw: () => drawMap() },
  { file: 'docs/map-phone.svg', draw: () => drawMap({ phone: true }) },
]

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const { file, draw } of PICTURES) writeFileSync(new URL(file, root), draw())
  console.log(`Saved ${PICTURES.length} pictures in docs/`)
}
