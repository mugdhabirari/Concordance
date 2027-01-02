import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { FIELD_BY_KEY } from '../data/patientModel.js'
import Field from './Field.jsx'

const genes = FIELD_BY_KEY.lung_genes_reported
const render = (value) => renderToStaticMarkup(<Field field={genes} value={value} onChange={() => {}} />)

describe('the gene tick-list', () => {
  it('starts with nothing ticked', () => {
    expect(render('unknown')).toContain('0 of 10 ticked')
    expect(render('unknown')).not.toContain('checked=""')
  })
  it('shows what is ticked, in plain names', () => {
    const html = render(['EGFR', 'ERBB2'])
    expect(html).toContain('2 of 10 ticked')
    expect(html.match(/checked=""/g)).toHaveLength(2)
    expect(html).toContain('HER2 (ERBB2)')
  })
})
