// Layer 0: the single patient/tumor profile object, built from
// files/layer0_patient_profile_schema.json. Layer 1 (recommendationEngine.js)
// and Layer 2 (recurrenceAssayFit.js / recurrenceAssayEligibility.js) both
// read fields off this same object — neither collects its own separate
// inputs.
//
// This module owns:
//   - a blank profile: every field starts unanswered (no pre-selected
//     default), so a doctor must make an explicit choice before anything
//     gated on that field can appear
//   - progressive disclosure: a field is visible only when its `shown_when`
//     expression evaluates true against the current profile. An unanswered
//     gating field never satisfies a `shown_when` clause — for either `==`
//     or `!=` — so nothing downstream reveals itself prematurely. Fields
//     marked `shown_when: "false"` are forward-looking placeholders that
//     must never be surfaced.
//   - the submit gate: whether every `always_ask` field has been explicitly
//     answered, which is what unlocks Layer 1.

function sortedGroups(schema) {
  return [...schema.groups].sort((a, b) => a.order - b.order)
}

export function allFields(schema) {
  return sortedGroups(schema).flatMap((g) => g.fields)
}

// number fields start as '' (blank input); every other type starts as null
// (no option selected) — both read as "unanswered".
export function getDefaultProfile(schema) {
  const profile = {}
  for (const field of allFields(schema)) {
    profile[field.id] = field.type === 'number' ? '' : null
  }
  return profile
}

function isUnanswered(value) {
  return value === null || value === undefined || value === ''
}

// A single "field == 'value'" or "field != value" clause, quotes optional.
// An unanswered gating field can't satisfy either operator — there's no
// value yet to compare against.
function evalClause(clause, profile) {
  const match = clause.trim().match(/^(\w+)\s*(==|!=)\s*'?([^']*?)'?$/)
  if (!match) return true
  const [, field, op, rawValue] = match
  const actual = profile[field]
  if (isUnanswered(actual)) return false
  const expected = rawValue === 'true' ? true : rawValue === 'false' ? false : rawValue
  return op === '==' ? actual === expected : actual !== expected
}

export function isFieldVisible(field, profile) {
  if (field.shown_when === 'false' || field.shown_when === false) return false
  if (!field.shown_when) return true
  return field.shown_when.split(/\s+AND\s+/).every((clause) => evalClause(clause, profile))
}

// Schema groups, in order, each carrying only the fields that should be
// surfaced given the current profile — placeholders and not-yet-relevant
// fields are already filtered out, and empty groups are dropped.
export function visibleGroups(schema, profile) {
  return sortedGroups(schema)
    .map((g) => ({ ...g, fields: g.fields.filter((f) => isFieldVisible(f, profile)) }))
    .filter((g) => g.fields.length > 0)
}

// Layer 1 (and therefore Layer 2) only unlocks once every always-ask field
// has an explicit answer — this is what the Submit button gates on.
export function isProfileSubmittable(schema, profile) {
  return allFields(schema)
    .filter((f) => f.always_ask)
    .every((f) => !isUnanswered(profile[f.id]))
}
