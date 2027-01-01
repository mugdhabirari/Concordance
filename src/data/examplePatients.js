// The invented patients of every cancer, each labelled with the cancer it belongs to.

import { CANCERS } from '../cancers/index.js'
import { createPatient } from './patientModel.js'

export const EXAMPLE_PATIENTS = CANCERS.flatMap((cancer) =>
  cancer.examples.map((example) => ({ ...example, cancer: cancer.id, cancerLabel: cancer.label })))

export function createExamplePatient(id, today = new Date()) {
  const example = EXAMPLE_PATIENTS.find((item) => item.id === id) || EXAMPLE_PATIENTS[0]
  return createPatient({ cancer: example.cancer, ...example.build(today) })
}
