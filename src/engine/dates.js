// Whole calendar months between a recorded date (YYYY-MM-DD) and today.
// null when the date is missing, malformed or in the future, so a caller can only answer
// "can't tell" and never guesses.

import { isUnknown } from '../data/patientModel.js'

export function parseDay(value) {
  if (isUnknown(value)) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value))
  if (!match) return null
  const [, y, m, d] = match.map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null
}

export function monthsSince(value, today) {
  const from = parseDay(value)
  const now = today instanceof Date ? today : new Date(today)
  if (!from || Number.isNaN(now.getTime())) return null
  // The day on the user's own calendar, so an evening check does not count as tomorrow.
  const to = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  if (from > to) return null
  const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth())
  return to.getUTCDate() < from.getUTCDate() ? months - 1 : months
}
