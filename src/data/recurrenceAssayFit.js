// Computes ASCO / NICE "fit for this patient" signals for the genomic
// recurrence-risk assays, using only files/recurrence_assays_kb.json's
// `guideline_rules` and `cross_cutting_concepts.hard_stops_both_guidelines`,
// read off the Layer 0 patient profile (node_status, menopausal_status).
// This is a lookup into that data — nothing here is an authored clinical
// claim. Where the source data doesn't state a verdict for a given
// combination, the result is `not_addressed` rather than an inferred one.

const GUIDELINE_KEY = {
  oncotype_dx: 'oncotype',
  prosigna: 'prosigna',
  mammaprint: 'mammaprint',
  endopredict: 'endopredict',
  bci: 'bci',
}

export const VERDICT_META = {
  recommended: { label: 'Recommended', tone: 'good' },
  option_if_intermediate_risk: { label: 'Option — if intermediate risk', tone: 'caution' },
  inconclusive: { label: 'Inconclusive', tone: 'caution' },
  not_recommended: { label: 'Not recommended', tone: 'bad' },
  not_addressed: { label: 'Not addressed by this guideline', tone: 'neutral' },
  hard_stop: { label: 'Not supported (4+ nodes)', tone: 'bad' },
}

function hardStop(kb) {
  return { verdict: 'hard_stop', detail: kb.cross_cutting_concepts.hard_stops_both_guidelines[1] }
}

function ascoFit(kb, testId, profile) {
  if (profile.node_status === 'nodes_4_plus') return hardStop(kb)
  const key = GUIDELINE_KEY[testId]
  const branch =
    profile.menopausal_status === 'postmenopausal_or_over50'
      ? kb.guideline_rules.asco_2022_S4.postmenopausal_or_over50
      : kb.guideline_rules.asco_2022_S4.premenopausal_or_50_or_under

  if (profile.node_status === 'node_negative') {
    const verdict = branch.node_negative[key]
    return verdict ? { verdict } : { verdict: 'not_addressed' }
  }

  const rule = branch.nodes_1_to_3
  if (rule.all) return { verdict: rule.all, detail: rule.reason }
  const verdict = rule[key]
  return verdict ? { verdict } : { verdict: 'not_addressed' }
}

function niceFit(kb, testId, profile) {
  if (profile.node_status === 'nodes_4_plus') return hardStop(kb)
  const key = GUIDELINE_KEY[testId]
  const rules = kb.guideline_rules.nice_dg58_S5

  if (profile.node_status === 'node_negative') {
    const verdict = rules.node_negative[key]
    return verdict ? { verdict, detail: rules.node_negative.condition } : { verdict: 'not_addressed' }
  }

  // nodes_1_to_3 is keyed irregularly in the source: mammaprint/prosigna are
  // stated directly (apply regardless of menopausal status); oncotype and
  // endopredict's verdict is only given for the premenopausal combination —
  // the postmenopausal case is genuinely unaddressed by this source.
  const rule = rules.nodes_1_to_3
  if (key === 'mammaprint' || key === 'prosigna') {
    return { verdict: rule[key], detail: rule.note }
  }
  if (key === 'oncotype' || key === 'endopredict') {
    if (profile.menopausal_status === 'premenopausal_or_50_or_under') {
      return { verdict: rule.premenopausal_oncotype_endopredict_prosigna, detail: rule.note }
    }
    return { verdict: 'not_addressed', detail: rule.note }
  }
  return { verdict: 'not_addressed' }
}

export function getFitSignals(kb, testId, profile) {
  return {
    asco: ascoFit(kb, testId, profile),
    nice: niceFit(kb, testId, profile),
  }
}
