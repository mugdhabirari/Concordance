// Decision registry — spec §4. One module per decision (D1..D7).
// D1 is Tier 1 (fully built); D2..D7 are Tier 2 (trigger-only, spec §1.1).
// Ordered D1..D7 for stable presentation.

import * as d1 from './d1.js'
import * as d2 from './d2.js'
import * as d3 from './d3.js'
import * as d4 from './d4.js'
import * as d5 from './d5.js'
import * as d6 from './d6.js'
import * as d7 from './d7.js'

export const DECISIONS = [d1, d2, d3, d4, d5, d6, d7]
export const DECISION_BY_ID = Object.fromEntries(DECISIONS.map((d) => [d.meta.id, d]))

export { d1, d2, d3, d4, d5, d6, d7 }
