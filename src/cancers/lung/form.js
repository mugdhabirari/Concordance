// Which lung cancer questions the form shows. Form flow only: nothing here recommends a test.

import { isUnknown } from '../../data/unknown.js'
import { rowFields } from '../../engine/rowFields.js'
import { TEST_TABLE } from './testTable.js'
import { cancerType, findSituation } from './tree.js'

// Asked only once an earlier answer makes them matter.
const onFile = (p) => p.lung_gene_test === 'on_file'
const nothingFound = (p) => onFile(p) && p.lung_gene_found === 'none'
const FOLLOW_UP = {
  lung_drug_plan: (p) => !isUnknown(p.lung_stage) && p.lung_stage !== 'IA',
  lung_gene_found: onFile,
  lung_genes_reported: nothingFound,
  lung_gene_sample: nothingFound,
  lung_retest_sample: (p) => p.lung_gene_retest === 'no_mutation',
}

export function visibleLungFields(patient) {
  const type = cancerType(patient)
  const keys = ['lung_cell_type']
  if (type.id === null || type.id === 'SMALL_CELL') return keys
  keys.push('lung_setting')
  if (patient.lung_setting === 'metastatic') {
    keys.push('lung_treatment_status')
    if (patient.lung_treatment_status === 'progressed') keys.push('lung_last_treatment')
  }
  keys.push(...rowFields(TEST_TABLE, findSituation(patient, type).id, type.id))
  return keys.filter((key) => !FOLLOW_UP[key] || FOLLOW_UP[key](patient))
}
