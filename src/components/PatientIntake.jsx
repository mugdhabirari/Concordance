import { visibleGroups } from '../data/intakeVisibility.js'
import Field from './Field.jsx'

// Layer 0 intake — one continuous form, grouped per spec §2 (brief T7).
// Progressive disclosure via visibleGroups(patient). Nothing recommends or
// updates live; a single Evaluate button submits. subtype is never asked.
export default function PatientIntake({ patient, onChange, onEvaluate, onLoadD1Example, onRunD1Example, onNewPatient }) {
  const groups = visibleGroups(patient)
  return (
    <form className="intake" onSubmit={(e) => { e.preventDefault(); onEvaluate() }}>
      {groups.map((group) => (
        <section className="intake-group" key={group.id}>
          <div className="intake-group-head">
            <h2 className="intake-group-title">{group.label}</h2>
            <span className="intake-group-note">{group.note}</span>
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
          Nothing is evaluated until you press Evaluate. Fields left as <strong>Unknown</strong> are
          reported as indeterminate — the system never infers a missing value.
        </p>
        <div className="intake-action-buttons">
          <button type="button" className="btn-evaluate" onClick={onRunD1Example}>
            Run D1 example
          </button>
          <button type="button" className="btn-example" onClick={onLoadD1Example}>
            Load D1 into form
          </button>
          <button type="button" className="btn-example" onClick={onNewPatient}>
            New patient
          </button>
          <button type="submit" className="btn-example">Evaluate this patient</button>
        </div>
      </div>
    </form>
  )
}
