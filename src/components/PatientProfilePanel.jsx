import SegmentedControl from './SegmentedControl.jsx'
import layer0Schema from '../data/layer0Schema.js'
import { visibleGroups } from '../data/patientProfile.js'

const GROUP_LABELS = {
  diagnosis_pathology: 'Diagnosis & pathology',
  staging: 'Staging',
  patient_factors: 'Patient factors',
  treatment_history: 'Treatment history',
  specimen: 'Specimen',
}

// Display text for enum option values the schema doesn't already label —
// the schema gives each field a human label, but not per-option display
// text, so that presentation detail lives here.
const OPTION_LABELS = {
  subtype: {
    tbd: 'Newly diagnosed — subtype TBD',
    hrpos: 'HR+ / HER2−',
    her2pos: 'HER2+',
    tnbc: 'Triple-negative (TNBC)',
  },
  grade: { 1: 'Grade 1', 2: 'Grade 2', 3: 'Grade 3', unknown: 'Unknown' },
  stage: { early: 'Early / resectable', advanced: 'Advanced / metastatic' },
  node_status: { node_negative: 'Node-negative', nodes_1_to_3: '1–3 nodes', nodes_4_plus: '4+ nodes' },
  menopausal_status: {
    postmenopausal_or_over50: 'Postmenopausal (or >50)',
    premenopausal_or_50_or_under: 'Premenopausal (or ≤50)',
  },
  treatment_status: { naive: 'Treatment-naive', progressed: 'Progressed on therapy' },
  tissue_availability: { adequate: 'Adequate', limited: 'Limited / insufficient' },
}

function optionLabel(fieldId, value) {
  return OPTION_LABELS[fieldId]?.[value] ?? value
}

function FieldControl({ field, value, onChange }) {
  if (field.type === 'boolean') {
    return (
      <SegmentedControl
        value={value}
        onChange={onChange}
        options={[
          { value: true, label: 'Yes' },
          { value: false, label: 'No' },
        ]}
      />
    )
  }

  if (field.type === 'number') {
    return <input type="number" min="0" step="0.1" value={value} onChange={(e) => onChange(e.target.value)} />
  }

  // enum — short option lists read as a segmented control (matches the
  // existing subtype/stage pattern); longer ones use a dropdown.
  if (field.options.length <= 3) {
    return (
      <SegmentedControl
        value={value}
        onChange={onChange}
        options={field.options.map((o) => ({ value: o, label: optionLabel(field.id, o) }))}
      />
    )
  }

  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      <option value="" disabled>
        Select…
      </option>
      {field.options.map((o) => (
        <option key={o} value={o}>
          {optionLabel(field.id, o)}
        </option>
      ))}
    </select>
  )
}

function PatientProfilePanel({ profile, onChange, canSubmit, onSubmit }) {
  const groups = visibleGroups(layer0Schema, profile)

  return (
    <div className="panel">
      {groups.map((group) => (
        <div className="profile-group" key={group.group}>
          <div className="profile-group-title">{GROUP_LABELS[group.group] || group.group}</div>
          {group.fields.map((field) => (
            <div className="control-block" key={field.id}>
              <div className="control-label">{field.label}</div>
              <FieldControl field={field} value={profile[field.id]} onChange={(v) => onChange(field.id, v)} />
            </div>
          ))}
        </div>
      ))}

      <div className="submit-block">
        <button type="button" className="submit-btn" disabled={!canSubmit} onClick={onSubmit}>
          Continue to test recommendations
        </button>
        {!canSubmit && <div className="hint">Answer every required field above to continue.</div>}
      </div>
    </div>
  )
}

export default PatientProfilePanel
