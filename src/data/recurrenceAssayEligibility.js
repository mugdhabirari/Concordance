// Eligibility (can this test be ordered at all?) computed from
// recurrence_assays_kb.json's `eligibility_gates_model` (category-wide gates
// shared by every recurrence assay) plus each test's own `eligibility_gates`
// — per the KB's own framing, eligibility is prior to and distinct from
// guideline "fit" (recurrenceAssayFit.js). Every gate's reason text shown to
// the user is the KB's own wording, never authored here.
//
// The gates in the KB are prose with a `type` tag (e.g. "menopausal",
// "stage/nodes"), not a formal expression grammar like Layer 0's
// `shown_when` — so unlike patientProfile.js's evaluator, this file maps
// each gate `type` to an explicit profile check. The clinical requirement
// itself (e.g. "Prosigna requires postmenopausal") always comes from the KB;
// only the wiring from `type` to a profile field is written here.

function passesDiagnosis(profile) {
  return profile.diagnosis_confirmed === true
}
function passesReceptor(profile) {
  return profile.subtype === 'hrpos'
}
function passesStage(profile) {
  return profile.stage === 'early'
}
function passesNodes(profile) {
  return profile.node_status === 'node_negative' || profile.node_status === 'nodes_1_to_3'
}
function passesMenopausal(profile) {
  return profile.menopausal_status === 'postmenopausal_or_over50'
}
function passesTreatmentNaive(profile) {
  return profile.treatment_status === 'naive' && profile.prior_neoadjuvant_chemo !== true
}
function passesExtendedEndocrineWindow(profile) {
  return profile.completed_extended_endocrine_window === true
}

// A gate's `type` can name more than one axis (e.g. "stage/nodes",
// "diagnosis/receptor") — every named axis must pass.
function evaluateGate(gate, profile) {
  const type = gate.type || ''
  const checks = []
  if (type.includes('diagnosis')) checks.push(passesDiagnosis(profile))
  if (type.includes('receptor')) checks.push(passesReceptor(profile))
  if (type.includes('stage')) checks.push(passesStage(profile))
  if (type.includes('nodes')) checks.push(passesNodes(profile))
  if (type.includes('menopausal')) checks.push(passesMenopausal(profile))
  if (type.includes('timing')) checks.push(passesExtendedEndocrineWindow(profile))
  else if (type.includes('treatment')) checks.push(passesTreatmentNaive(profile))
  if (checks.length === 0) return true // unrecognized gate type — don't block on something we can't evaluate
  return checks.every(Boolean)
}

// BCI is the eligibility model's documented exception: it needs the
// OPPOSITE treatment gate (extended-endocrine-window completed), so it's
// excluded from the shared category "treatment" gate and instead carries
// its own "treatment/timing" gate in its per-test eligibility_gates.
function categoryGates(kb, testId) {
  return kb.eligibility_gates_model.category_gates_all_recurrence_assays.filter(
    (g) => !(testId === 'bci' && g.type === 'treatment'),
  )
}

export function getEligibility(kb, testId, profile) {
  const test = kb.tests.find((t) => t.id === testId)
  const gates = [...categoryGates(kb, testId), ...(test?.eligibility_gates || [])]
  const results = gates.map((g) => ({ text: g.gate, pass: evaluateGate(g, profile) }))
  const failedGates = results.filter((r) => !r.pass)
  return { eligible: failedGates.length === 0, gates: results, failedGates }
}
