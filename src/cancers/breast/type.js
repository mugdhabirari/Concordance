// Which type of breast cancer: worked out from ER, PR and HER2, never asked.

import { isUnknown } from '../../data/unknown.js'

// HER2 result worked out from the recorded status, IHC and ISH together.
// value is 'positive' | 'negative' | null. When null, `need` says what would settle it and
// `unfinished` is true if the lab work itself is incomplete (IHC 2+ with no ISH).
export function deriveHer2(patient) {
  const { her2_status: status, her2_ihc_score: ihc, her2_ish_result: ish } = patient
  const pending = (need, unfinished = false) => ({ value: null, need, unfinished })

  if (ihc === '2+' && ish === 'not_done') return pending('HER2 ISH result (IHC was 2+)', true)

  const fromLab = ihc === '3+' || ish === 'amplified'
    ? 'positive'
    : ihc === '0' || ihc === '1+' || (ihc === '2+' && ish === 'not_amplified')
      ? 'negative'
      : null
  const stated = isUnknown(status) ? null : status === 'positive' ? 'positive' : 'negative'

  if (stated && fromLab && stated !== fromLab) return pending('HER2 answers that agree (the status and the IHC or ISH result differ)')
  const value = stated || fromLab
  if (value) return { value, need: null, unfinished: false }
  return pending(ihc === '2+' ? 'HER2 ISH result (IHC was 2+)' : 'HER2 result')
}

// Derived subtype. NEVER asked; always computed from receptor fields.
// Returns one of: 'HER2_POSITIVE' | 'HR_POS_HER2_NEG' | 'TNBC' | 'INDETERMINATE'.
// If any receptor input needed for the matched branch is unknown, returns
// INDETERMINATE — the model never infers a subtype from partial receptors.
export function deriveSubtype(patient) {
  const er = patient.er_status
  const pr = patient.pr_status
  const her2 = deriveHer2(patient).value

  if (her2 === 'positive') return 'HER2_POSITIVE'
  if (her2 === null) return 'INDETERMINATE'

  // ER unknown -> cannot place on HR axis.
  if (isUnknown(er)) return 'INDETERMINATE'

  const hrPos = er === 'positive' || pr === 'positive'
  if (hrPos) return 'HR_POS_HER2_NEG'

  // er negative here; TNBC also requires pr negative.
  if (er === 'negative' && pr === 'negative') return 'TNBC'

  // e.g. er negative but pr unknown -> cannot confirm TNBC.
  return 'INDETERMINATE'
}
