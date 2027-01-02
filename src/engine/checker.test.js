import { describe, expect, it } from 'vitest'
import { checkTests } from './checker.js'
import { no, unsure, yes } from './conditions.js'

// The four checks on a made-up row, with no real cancer involved.

const row = (parts) => ({ id: 'ROW-X', test: 'Made-up test', when: ['HERE'], types: 'any', field: 'x', sample: 'Blood', decides: 'nothing real', ...parts })
const verdict = (x, parts) =>
  checkTests({ x }, { situation: 'HERE', type: { id: null } }, { table: [row(parts)], notYet: [] })[0].verdict

describe('the four checks', () => {
  it.each([
    ['not_done', 'MISSING'], ['ordered', 'WAITING'], ['failed', 'REPEAT'], ['on_file', 'DONE'], ['unknown', 'CANT_TELL'],
  ])('%s gives %s', (state, expected) => expect(verdict(state)).toBe(expected))

  it('a test that does not apply is not needed, whatever is on file', () => {
    for (const state of ['not_done', 'on_file', 'unknown']) expect(verdict(state, { who: () => no('x') })).toBe('NOT_NEEDED')
  })

  it('a test nobody can act on is not asked for, and not asked to be redone', () => {
    const settled = { open: () => no('already decided') }
    expect(verdict('not_done', settled)).toBe('NOT_NEEDED')
    expect(verdict('on_file', { ...settled, stillCounts: () => no('incomplete') })).toBe('NOT_NEEDED')
    expect(verdict('on_file', { ...settled, stillCounts: () => yes })).toBe('DONE')
  })

  it('a result that falls short is repeated only once the decision is known to be open', () => {
    const short = { stillCounts: () => no('incomplete') }
    expect(verdict('on_file', short)).toBe('REPEAT')
    expect(verdict('on_file', { ...short, open: () => yes })).toBe('REPEAT')
    expect(verdict('on_file', { ...short, open: () => unsure('the plan') })).toBe('CANT_TELL')
  })
})
