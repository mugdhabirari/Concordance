// Breast cancer: everything the engine needs to know about it.

import { BREAST_EXAMPLES } from './examples.js'
import { BREAST_FIELDS } from './fields.js'
import { visibleBreastFields } from './form.js'
import { compareRecurrenceAssays } from './recurrenceAssays.js'
import { NOT_YET_RECOMMENDED, TEST_TABLE } from './testTable.js'
import { cancerType, findSituation, SITUATION_LABEL } from './tree.js'

export const BREAST = {
  id: 'breast',
  label: 'Breast cancer',
  fields: BREAST_FIELDS,
  visibleFields: visibleBreastFields,
  examples: BREAST_EXAMPLES,
  // the tree
  cancerType,
  findSituation,
  situationLabel: SITUATION_LABEL,
  // the test table
  table: TEST_TABLE,
  notYet: NOT_YET_RECOMMENDED,
  details: { RECURRENCE_ASSAYS: compareRecurrenceAssays },
  // extra facts for the top of the results screen
  headerFacts: [{ key: 'menopausal_status' }, { key: 'node_status', prefix: 'Lymph nodes' }],
}
