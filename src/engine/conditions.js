// What a row's condition can answer: yes, no(reason) or unsure(what is needed).
// yesWith(note) is a yes that says what the result on file showed.
// A blank field is always unsure, never no.

import { TRI_UNKNOWN } from './triLogic.js'

export const yes = Object.freeze({ ok: true })
export const yesWith = (note) => ({ ok: true, note })
export const no = (why) => ({ ok: false, why })
export const unsure = (need) => ({ ok: TRI_UNKNOWN, need })

// Turn a three-valued answer into a condition.
export const when = (value, { why, need }) => (value === true ? yes : value === false ? no(why) : unsure(need))
