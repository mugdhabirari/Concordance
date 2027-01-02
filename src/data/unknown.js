// The one "not answered" value. Kept in its own file so every part of the app, and every
// cancer folder, can use it without depending on the patient model.

export const UNKNOWN = 'unknown'

export function isUnknown(value) {
  return value === UNKNOWN || value === undefined || value === null || value === ''
}
