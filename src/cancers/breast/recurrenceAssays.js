// Side-by-side guideline positions for the recurrence-score tests, shown when a recurrence
// score is on the list. Positions are read from recurrence_assays_kb.json, kept apart and
// never merged or ranked.

import { recurrenceAssaysKb } from '../../data/kb.js'
import { isUnknown } from '../../data/unknown.js'
import { cmpEq, cmpGt, triOr, TRI_UNKNOWN } from '../../engine/triLogic.js'

const ASCO = recurrenceAssaysKb.guideline_rules.asco_2022_S4
const NICE = recurrenceAssaysKb.guideline_rules.nice_htg719_S5

const ASSAYS = [
  { id: 'oncotype_dx', key: 'oncotype', name: 'Oncotype DX' },
  { id: 'mammaprint', key: 'mammaprint', name: 'MammaPrint', limit: 'US label: no positive nodes, tumour up to 5 cm.' },
  { id: 'endopredict', key: 'endopredict', name: 'EndoPredict' },
  { id: 'prosigna', key: 'prosigna', name: 'Prosigna', limit: 'For use after menopause only.' },
]
const COMPARABLE = ['recommended', 'not_recommended', 'inconclusive', 'option', 'option_if_intermediate_risk']
const FAVOURABLE = ['recommended', 'option', 'option_if_intermediate_risk']

function ascoPosition(key, patient) {
  const olderGroup = triOr(cmpEq(patient.menopausal_status, 'post'), cmpGt(patient.age, 50))
  if (olderGroup === TRI_UNKNOWN) return 'indeterminate'
  const group = ASCO[olderGroup ? 'postmenopausal_or_over50' : 'premenopausal_or_50_or_under']
  const bucket = group[patient.node_status === '1_to_3' ? 'nodes_1_to_3' : 'node_negative']
  return bucket.all || bucket[key] || 'not_addressed'
}

function nicePosition(key, patient) {
  const menopause = patient.menopausal_status
  if (patient.node_status === '1_to_3') {
    if (isUnknown(menopause)) return 'indeterminate'
    return NICE.nodes_1_to_3[menopause === 'post' ? 'postmenopausal' : 'premenopausal'][key] || 'not_addressed'
  }
  if (key === 'prosigna' && menopause === 'pre') return 'not_recommended'
  return NICE.node_negative[key] || 'not_addressed'
}

export function compareRecurrenceAssays(patient) {
  return ASSAYS.map(({ id, key, name, limit }) => {
    const asco = ascoPosition(key, patient)
    const nice = nicePosition(key, patient)
    return {
      id,
      name,
      asco,
      nice,
      disagree: COMPARABLE.includes(asco) && COMPARABLE.includes(nice) && FAVOURABLE.includes(asco) !== FAVOURABLE.includes(nice),
      limit: limit || null,
    }
  })
}
