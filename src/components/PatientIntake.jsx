import { visibleGroups } from '../data/intakeVisibility.js'
import { CANCERS } from '../cancers/index.js'
import Field from './Field.jsx'

// One continuous form. It asks which cancer first, then only what this patient's tests need. Nothing is checked
// until the button is pressed. The cancer type is never asked: it is worked out.
export default function PatientIntake({ patient, onChange, onEvaluate, onLoadExample, onNewPatient }) {
  return (
    <form className="intake" onSubmit={(e) => { e.preventDefault(); onEvaluate() }}>
      {CANCERS.map((cancer) => (
        <div className="intake-examples" key={cancer.id}>
          <span className="intake-examples-label">{cancer.label}, invented patients:</span>
          {cancer.examples.map((example) => (
            <button key={example.id} type="button" className="btn-example" onClick={() => onLoadExample(example.id)}>
              {example.label}
            </button>
          ))}
        </div>
      ))}

      {visibleGroups(patient).map((group) => (
        <section className="intake-group" key={group.id}>
          <div className="intake-group-head">
            <h2 className="intake-group-title">{group.label}</h2>
            {group.note && <span className="intake-group-note">{group.note}</span>}
          </div>
          <div className="field-grid">
            {group.fields.map((field) => (
              <Field key={field.key} field={field} value={patient[field.key]} onChange={onChange} />
            ))}
          </div>
        </section>
      ))}

      <div className="intake-actions">
        <p className="intake-hint">
          A field left as <strong>Unknown</strong> is never treated as “no”. Concordance says what it still needs.
        </p>
        <div className="intake-action-buttons">
          <button type="button" className="btn-example" onClick={onNewPatient}>New patient</button>
          <button type="submit" className="btn-evaluate">Check tests</button>
        </div>
      </div>
    </form>
  )
}
