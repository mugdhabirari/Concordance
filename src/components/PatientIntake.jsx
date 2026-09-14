import { deriveSubtype, isUnknown } from '../data/patientModel.js'
import { visibleGroups } from '../data/intakeVisibility.js'
import Field from './Field.jsx'

const WORKFLOW_LANES = [
  {
    id: 'patient-disease',
    number: '01',
    title: 'Patient and disease',
    description: 'Diagnosis, subtype, stage, pathology, age, and risk context.',
    groups: ['identity', 'demographics', 'pathology', 'setting'],
  },
  {
    id: 'treatment-progression',
    number: '02',
    title: 'Treatment and progression',
    description: 'Prior treatment, current line, progression, and next decision timing.',
    groups: ['treatment'],
  },
  {
    id: 'testing-specimens',
    number: '03',
    title: 'Testing and specimens',
    description: 'Prior molecular coverage, pending work, result timing, and usable tissue.',
    groups: ['results'],
  },
]

const SUBTYPE_LABELS = {
  HER2_POSITIVE: 'HER2-positive',
  HR_POS_HER2_NEG: 'HR+ / HER2−',
  TNBC: 'Triple-negative',
  INDETERMINATE: 'Needs receptor data',
}

const SETTING_LABELS = {
  early_operable: 'Early / operable',
  locally_advanced: 'Locally advanced',
  metastatic: 'Metastatic',
  unknown: 'Needs disease setting',
}

function progressionLabel(patient) {
  if (patient.progressing_on_endocrine_therapy === true) return 'Endocrine progression'
  if (patient.progressing_on_endocrine_therapy === false) return 'No endocrine progression recorded'
  return 'Progression status unknown'
}

function testingLabel(patient) {
  if (patient.esr1_tested_this_progression === true) return 'ESR1 covered this progression'
  if (patient.esr1_tested_this_progression === false) return 'ESR1 not tested this progression'
  if (!isUnknown(patient.somatic_ngs_done) && patient.somatic_ngs_done !== 'none') return 'Prior somatic testing recorded'
  return 'Testing history unresolved'
}

function MolecularCaseContext({ patient }) {
  return (
    <section className="molecular-case-context" aria-label="Current molecular case context">
      <div className="molecular-case-identity">
        <span className="diagnostic-kicker">Current case</span>
        <strong>{patient.patient_name || 'Unnamed synthetic case'}</strong>
        <span className="mono">{patient.mrn || 'No local identifier'}</span>
      </div>
      <dl className="molecular-case-facts">
        <div><dt>Disease setting</dt><dd>{SETTING_LABELS[patient.setting] || patient.setting}</dd></div>
        <div><dt>Derived subtype</dt><dd>{SUBTYPE_LABELS[deriveSubtype(patient)]}</dd></div>
        <div><dt>Progression</dt><dd>{progressionLabel(patient)}</dd></div>
        <div><dt>Prior testing</dt><dd>{testingLabel(patient)}</dd></div>
      </dl>
    </section>
  )
}

// Patient context intake for the deterministic D1-D7 decision engine.
// Progressive disclosure is preserved through visibleGroups(patient). Nothing
// recommends or updates live; the clinician explicitly starts evaluation.
export default function PatientIntake({ patient, onChange, onEvaluate, onLoadDemo, demoNotice }) {
  const groups = visibleGroups(patient)
  const answered = groups.reduce(
    (count, group) => count + group.fields.filter((field) => !isUnknown(patient[field.key])).length,
    0,
  )
  const total = groups.reduce((count, group) => count + group.fields.length, 0)

  return (
    <form
      className="intake molecular-intake"
      aria-label="Molecular workup intake"
      onSubmit={(event) => { event.preventDefault(); onEvaluate() }}
    >
      {onLoadDemo && (
        <aside className="molecular-demo-panel" aria-label="Local molecular demo">
          <div>
            <span className="diagnostic-kicker">Local / synthetic</span>
            <strong>Metastatic progression · ESR1 pathway</strong>
            <p>Synthetic FHIR fixture loads fictional data locally to exercise D1–D7. No network, EHR, or patient record is accessed.</p>
          </div>
          <button type="button" className="btn-demo-primary" onClick={onLoadDemo}>
            Load synthetic D5 / ESR1 demo
          </button>
          {demoNotice && <p className="demo-status" role="status">{demoNotice}</p>}
        </aside>
      )}

      <MolecularCaseContext patient={patient} />

      <div className="molecular-intake-status">
        <div>
          <span className="diagnostic-kicker">Patient context</span>
          <strong>{answered} of {total} visible facts entered</strong>
        </div>
        <progress value={answered} max={total || 1} aria-label={`${answered} of ${total} visible facts entered`} />
        <p>Relevant questions appear as disease context becomes known. Unknown values stay explicit.</p>
      </div>

      <nav className="molecular-section-nav" aria-label="Patient context sections">
        {WORKFLOW_LANES.map((lane) => (
          <a key={lane.id} href={`#${lane.id}`}>
            <span>{lane.number}</span>
            <strong>{lane.title}</strong>
          </a>
        ))}
      </nav>

      {WORKFLOW_LANES.map((lane) => {
        const laneGroups = groups.filter((group) => lane.groups.includes(group.id))
        return (
          <section className="molecular-lane" id={lane.id} key={lane.id}>
            <header className="molecular-lane-head">
              <span>{lane.number}</span>
              <div>
                <h2>{lane.title}</h2>
                <p>{lane.description}</p>
              </div>
            </header>

            {laneGroups.length > 0 ? laneGroups.map((group) => (
              <section className="intake-group" key={group.id}>
                <div className="intake-group-head">
                  <h3 className="intake-group-title">{group.label}</h3>
                  <span className="intake-group-note">{group.note}</span>
                </div>
                <div className="field-grid">
                  {group.fields.map((field) => (
                    <Field key={field.key} field={field} value={patient[field.key]} onChange={onChange} />
                  ))}
                </div>
              </section>
            )) : (
              <div className="molecular-lane-locked">
                <strong>Questions appear when relevant</strong>
                <p>Complete the diagnosis and disease-setting facts above. Concordance does not ask unrelated questions or infer missing context.</p>
              </div>
            )}
          </section>
        )
      })}

      <div className="intake-actions molecular-intake-actions">
        <div>
          <span className="diagnostic-kicker">Before evaluation</span>
          <p className="intake-hint">
            Nothing is evaluated until you press Evaluate. Fields left as <strong>Unknown</strong> are
            reported as indeterminate — the system never infers a missing value.
          </p>
        </div>
        <button type="submit" className="btn-evaluate">Evaluate molecular workup <span>→</span></button>
      </div>
    </form>
  )
}
