// The two pictures at the top of the README. Each says one thing.
//   drawIdea   what the patient should have, minus what they have, is what is missing
//   drawLogic  the one question Concordance asks, split into its four checks
// The patient in drawIdea is the app's own "lung-two-genes" example, read from the code.

import { DRIVER_GENES } from '../src/cancers/lung/fields.js'
import { LUNG_EXAMPLES } from '../src/cancers/lung/examples.js'

const SHORT = { ERBB2: 'HER2' }
const patient = LUNG_EXAMPLES.find((example) => example.id === 'lung-two-genes').build()

export const SHOULD_HAVE = [...DRIVER_GENES, 'PD-L1']
export const HAS = [...patient.lung_genes_reported, ...(patient.lung_pdl1 === 'on_file' ? ['PD-L1'] : [])]
export const MISSING = SHOULD_HAVE.filter((name) => !HAS.includes(name))

const STYLE = `
svg{--bg:#f6f8fa;--edge:#d3dae2;--ghost:#e6ebf0;--ink:#16202d;--soft:#55616f;--gap:#c0262d;--gap-bg:#fdeaea;--ok:#1b7045}
@media (prefers-color-scheme:dark){svg{--bg:#141b25;--edge:#2f3a49;--ghost:#202a37;--ink:#ebf0f6;--soft:#a7b3c1;--gap:#ff8f8a;--gap-bg:#3a1f25;--ok:#74d3a0}}
text{font-family:"Avenir Next",Avenir,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;fill:var(--ink);font-size:16px}
.big{font-size:21px;font-weight:600}.mid{font-size:18px;font-weight:600}.soft{fill:var(--soft);font-size:15px}.sign{font-size:38px;font-weight:500;fill:var(--soft)}
.chip{font-size:14.5px;font-weight:600}.should{fill:none;stroke:var(--soft);stroke-width:1.5}.has{fill:var(--ink)}.on{fill:var(--bg)}
.ghost{fill:var(--ghost)}.gap{fill:var(--gap-bg);stroke:var(--gap);stroke-width:2}.red{fill:var(--gap)}.quiet{fill:var(--soft)}.green{fill:var(--ok)}
.line{fill:none;stroke:var(--soft);stroke-width:1.5}.box{fill:none;stroke:var(--ink);stroke-width:1.75}.ask{font-weight:600}
`.trim()

const esc = (words) => String(words).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const text = (x, y, words, cls = '', anchor = '') =>
  `<text x="${x}" y="${y}"${cls && ` class="${cls}"`}${anchor && ` text-anchor="${anchor}"`}>${esc(words)}</text>`

const frame = (width, height, title, parts) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t">
<title id="t">${esc(title)}</title>
<style>${STYLE}</style>
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--soft)"/></marker></defs>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" style="fill:var(--bg);stroke:var(--edge)"/>
${parts.join('\n')}
</svg>
`

// ── The idea ─────────────────────────────────────────────────────────────────
// Every result keeps the same place in all three groups, so the gap is visible as a gap.
function group(x, y, perRow, chipWidth, names, kind) {
  return SHOULD_HAVE.flatMap((name, index) => {
    const cx = x + (index % perRow) * (chipWidth + 8)
    const cy = y + Math.floor(index / perRow) * 42
    const here = names.includes(name)
    const shape = `<rect x="${cx}" y="${cy}" width="${chipWidth}" height="34" rx="6" class="${here ? kind : 'ghost'}"/>`
    const ink = { should: '', has: ' on', gap: ' red' }[kind]
    return here ? [shape, text(cx + chipWidth / 2, cy + 22, SHORT[name] || name, `chip${ink}`, 'middle')] : [shape]
  })
}

export function drawIdea({ phone = false } = {}) {
  const groups = [
    { title: 'Should have by now', names: SHOULD_HAVE, kind: 'should' },
    { title: 'Has', names: HAS, kind: 'has' },
    { title: 'Missing', names: MISSING, kind: 'gap' },
  ]
  const count = ({ names }) => `${names.length} results`
  const genes = patient.lung_genes_reported.length
  const title = 'What the patient should have, minus what they have, is what is missing'

  if (phone) {
    const parts = [text(20, 42, 'Invented patient. Lung cancer', 'big'), text(20, 69, 'that has spread, not treated yet.', 'big')]
    let y = 116
    groups.forEach((item, index) => {
      if (index) { parts.push(text(199, y + 6, index === 1 ? '−' : '=', 'sign', 'middle')); y += 46 }
      parts.push(text(20, y, item.title, `mid${item.kind === 'gap' ? ' red' : ''}`), text(378, y, count(item), 'soft', 'end'))
      parts.push(...group(20, y + 16, 4, 83.5, item.names, item.kind))
      y += 16 + 3 * 42 + 24
    })
    y += 12
    parts.push(text(20, y, 'The gene report says “nothing found”.'), text(20, y + 24, `It looked at ${genes} of the ${DRIVER_GENES.length} genes.`, 'ask'))
    return frame(398, y + 50, title, parts)
  }

  const parts = [text(28, 46, 'One invented patient. Lung cancer that has spread, not treated yet.', 'big')]
  groups.forEach((item, index) => {
    const x = 28 + index * 275
    parts.push(text(x, 96, item.title, `mid${item.kind === 'gap' ? ' red' : ''}`), text(x, 119, count(item), 'soft'))
    parts.push(...group(x, 136, 3, 72, item.names, item.kind))
    if (index) parts.push(text(x - 21.5, 227, index === 1 ? '−' : '=', 'sign', 'middle'))
  })
  parts.push(`<text x="28" y="342">The gene report says “nothing found”. <tspan class="ask">It looked at ${genes} of the ${DRIVER_GENES.length} genes.</tspan></text>`)
  return frame(840, 370, title, parts)
}

// ── The logic ────────────────────────────────────────────────────────────────
const HALVES = ['Should they have it by now?', 'Do they have it?']
const ASKS = [
  { ask: ['Does this test', 'fit this patient?'], no: 'Not needed', tone: 'quiet' },
  { ask: ['Could it still', 'change the plan?'], no: 'Not needed', tone: 'quiet' },
  { ask: ['Is there', 'a result?'], no: 'Missing', note: 'or waiting, if ordered', tone: 'red', phone: ['Missing', 'or waiting'] },
  { ask: ['Can we still', 'rely on it?'], no: 'Repeat or finish', tone: 'red', phone: ['Repeat', 'or finish'] },
]

export function drawLogic({ phone = false } = {}) {
  const title = 'One question, split into four checks that run on every test'
  const arrow = (d) => `<path d="${d}" class="line" marker-end="url(#a)"/>`

  if (phone) {
    const parts = []
    let y = 44
    ASKS.forEach((item, index) => {
      if (index % 2 === 0) { parts.push(text(20, y, HALVES[index / 2], 'big')); y += 22 }
      parts.push(`<rect x="20" y="${y}" width="186" height="66" rx="8" class="box"/>`)
      item.ask.forEach((words, i) => parts.push(text(113, y + 29 + i * 21, words, 'ask', 'middle')))
      parts.push(arrow(`M206 ${y + 33}H256`), text(229, y + 25, 'no', 'soft', 'middle'), text(264, y + 39, item.phone?.[0] || item.no, `mid${item.tone ? ` ${item.tone}` : ''}`))
      if (item.phone) parts.push(text(264, y + 58, item.phone[1], 'soft'))
      const last = index === 3
      const next = index === 1 ? 70 : 34
      parts.push(arrow(`M113 ${y + 66}V${y + 98}`), text(123, y + 88, 'yes', 'soft'))
      y += 66 + next
      if (last) parts.push(text(113, y + 20, 'Done', 'big green', 'middle'))
    })
    return frame(398, y + 46, title, parts)
  }

  const parts = []
  const W = 148
  const X = [28, 212, 396, 580]
  HALVES.forEach((words, index) => {
    const from = X[index * 2]
    parts.push(text(from, 44, words, 'big'), `<path d="M${from} 62H${X[index * 2 + 1] + W}" class="line" style="stroke-width:3;stroke:var(--ink)"/>`)
  })
  ASKS.forEach((item, index) => {
    const x = X[index]
    const mid = x + W / 2
    parts.push(`<rect x="${x}" y="82" width="${W}" height="74" rx="8" class="box"/>`)
    item.ask.forEach((words, i) => parts.push(text(mid, 115 + i * 21, words, 'ask', 'middle')))
    parts.push(arrow(`M${x + W} 119H${x + W + 35}`), text(x + W + 16, 110, 'yes', 'soft', 'middle'))
    parts.push(arrow(`M${mid} 156V196`), text(mid + 10, 180, 'no', 'soft'), text(mid, 220, item.no, `mid${item.tone ? ` ${item.tone}` : ''}`, 'middle'))
    if (item.note) parts.push(text(mid, 242, item.note, 'soft', 'middle'))
  })
  parts.push(text(769, 126, 'Done', 'mid green'))
  return frame(840, 268, title, parts)
}
