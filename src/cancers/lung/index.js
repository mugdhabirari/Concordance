// Lung cancer: everything the engine needs to know about it.

import { LUNG_EXAMPLES } from './examples.js'
import { LUNG_FIELDS } from './fields.js'
import { visibleLungFields } from './form.js'
import { NOT_YET_RECOMMENDED, TEST_TABLE } from './testTable.js'
import { cancerType, findSituation, SITUATION_LABEL } from './tree.js'

export const LUNG = {
  id: 'lung',
  label: 'Lung cancer',
  fields: LUNG_FIELDS,
  visibleFields: visibleLungFields,
  examples: LUNG_EXAMPLES,
  // the tree
  cancerType,
  findSituation,
  situationLabel: SITUATION_LABEL,
  // the test table
  table: TEST_TABLE,
  notYet: NOT_YET_RECOMMENDED,
  details: {},
  // extra facts for the top of the results screen
  headerFacts: [
    { key: 'lung_stage', prefix: 'Stage', asWritten: true, when: (p) => p.lung_setting === 'operable' },
    { key: 'lung_gene_found', prefix: 'Gene change', asWritten: true, when: (p) => p.lung_gene_test === 'on_file' && p.lung_gene_found !== 'none' },
  ],
}
