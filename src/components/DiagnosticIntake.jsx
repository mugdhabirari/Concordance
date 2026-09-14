import { DIAGNOSTIC_UNKNOWN } from '../diagnostics/diagnosticCase.js'

const UNKNOWN = DIAGNOSTIC_UNKNOWN

function valueOrEmpty(value) {
  return value === UNKNOWN || value === null || value === undefined ? '' : value
}

function FieldShell({ label, hint, children, className = '' }) {
  return (
    <label className={`diagnostic-field ${className}`}>
      <span className="diagnostic-field-label">{label}</span>
      {children}
      {hint && <span className="diagnostic-field-hint">{hint}</span>}
    </label>
  )
}

function SelectField({ label, path, value, options, onChange, hint }) {
  return (
    <FieldShell label={label} hint={hint}>
      <select className="input diagnostic-input" value={value} onChange={(event) => onChange(path, event.target.value)}>
        <option value={UNKNOWN}>Unknown</option>
        {options.map((option) => (
          <option value={option.value ?? option} key={option.value ?? option}>
            {option.label ?? option}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}

function TextField({ label, path, value, onChange, type = 'text', hint }) {
  const empty = valueOrEmpty(value)
  return (
    <FieldShell label={label} hint={hint}>
      <div className="diagnostic-input-row">
        <input
          className="input diagnostic-input"
          type={type}
          value={empty}
          placeholder="Not recorded"
          onChange={(event) => onChange(path, event.target.value || UNKNOWN)}
        />
        <button type="button" className={`unknown-button${value === UNKNOWN ? ' is-active' : ''}`} onClick={() => onChange(path, UNKNOWN)}>
          Unknown
        </button>
      </div>
    </FieldShell>
  )
}

function BooleanField({ label, path, value, onChange, hint }) {
  return (
    <FieldShell label={label} hint={hint}>
      <div className="diagnostic-segmented" role="group" aria-label={label}>
        {[
          [true, 'Yes'],
          [false, 'No'],
          [UNKNOWN, 'Unknown'],
        ].map(([optionValue, optionLabel]) => (
          <button
            type="button"
            key={String(optionValue)}
            className={`diagnostic-segment${value === optionValue ? ' is-active' : ''}${optionValue === UNKNOWN ? ' is-unknown' : ''}`}
            aria-pressed={value === optionValue}
            onClick={() => onChange(path, optionValue)}
          >
            {optionLabel}
          </button>
        ))}
      </div>
    </FieldShell>
  )
}

function PercentField({ label, path, value, onChange, hint }) {
  const empty = valueOrEmpty(value)
  return (
    <FieldShell label={label} hint={hint}>
      <div className="diagnostic-input-row">
        <div className="diagnostic-percent-input">
          <input
            className="input diagnostic-input"
            type="number"
            min="0"
            max="100"
            step="1"
            value={empty}
            placeholder="—"
            onChange={(event) => onChange(path, event.target.value === '' ? UNKNOWN : Number(event.target.value))}
          />
          <span>%</span>
        </div>
        <button type="button" className={`unknown-button${value === UNKNOWN ? ' is-active' : ''}`} onClick={() => onChange(path, UNKNOWN)}>
          Unknown
        </button>
      </div>
    </FieldShell>
  )
}

function BiomarkerCard({ name, path, value, onChange, showPercent = false, showHer2 = false }) {
  const statusOptions = showHer2
    ? [
        { value: 'POSITIVE', label: 'Positive' },
        { value: 'NEGATIVE', label: 'Negative' },
        { value: 'INDETERMINATE', label: 'Indeterminate' },
        { value: 'PENDING', label: 'Pending' },
        { value: 'NOT_PERFORMED', label: 'Not performed' },
      ]
    : [
        { value: 'POSITIVE', label: 'Positive' },
        { value: 'NEGATIVE', label: 'Negative' },
        { value: 'LOW_POSITIVE', label: 'Low positive' },
        { value: 'INDETERMINATE', label: 'Indeterminate' },
        { value: 'PENDING', label: 'Pending' },
        { value: 'NOT_PERFORMED', label: 'Not performed' },
      ]
  return (
    <article className="biomarker-card">
      <div className="biomarker-card-head">
        <div>
          <span className="diagnostic-kicker">BIOMARKER</span>
          <h3>{name}</h3>
        </div>
        <span className={`biomarker-status status-${String(value.status).toLowerCase()}`}>{String(value.status).replaceAll('_', ' ')}</span>
      </div>
      <div className="biomarker-fields">
        <SelectField
          label="Reported status"
          path={`${path}.status`}
          value={value.status}
          options={statusOptions}
          onChange={onChange}
        />
        {showPercent && (
          <PercentField label="Positive tumor nuclei" path={`${path}.percent`} value={value.percent} onChange={onChange} />
        )}
        <SelectField
          label="Method"
          path={`${path}.method`}
          value={value.method}
          options={showHer2 ? ['IHC', 'ISH', 'IHC_AND_ISH'] : ['IHC']}
          onChange={onChange}
        />
        {!showHer2 && (
          <SelectField
            label="Control status"
            path={`${path}.control_status`}
            value={value.control_status}
            options={[
              { value: 'PRESENT_ACCEPTABLE', label: 'Present / acceptable' },
              { value: 'ABSENT', label: 'Absent' },
              { value: 'UNACCEPTABLE', label: 'Unacceptable' },
              { value: 'NOT_REPORTED', label: 'Not reported' },
            ]}
            onChange={onChange}
          />
        )}
        {showHer2 && (
          <>
            <SelectField
              label={showHer2 ? 'HER2 IHC score' : 'IHC score'}
              path={`${path}.ihc_score`}
              value={value.ihc_score}
              options={['0', '1+', '2+', '3+']}
              onChange={onChange}
            />
            <SelectField
              label="ISH result"
              path={`${path}.ish_result`}
              value={value.ish_result}
              options={[
                { value: 'AMPLIFIED', label: 'Amplified' },
                { value: 'NOT_AMPLIFIED', label: 'Not amplified' },
                { value: 'INDETERMINATE', label: 'Indeterminate' },
                { value: 'PENDING', label: 'Pending' },
                { value: 'NOT_PERFORMED', label: 'Not performed' },
              ]}
              onChange={onChange}
            />
          </>
        )}
        <TextField label="Reported date" path={`${path}.reported_at`} value={value.reported_at} onChange={onChange} type="date" />
      </div>
    </article>
  )
}

function ContextValue({ label, value }) {
  const displayed = value === UNKNOWN || value === '' || value === null || value === undefined
    ? 'Unknown'
    : String(value).replaceAll('_', ' ')
  return <span><small>{label}</small><strong>{displayed}</strong></span>
}

function CaseContextBar({ diagnosticCase }) {
  const { diagnosis, biomarkers, staging, patient } = diagnosticCase
  const caseName = valueOrEmpty(patient.display_name) || 'Unnamed synthetic case'
  const localIdentifier = valueOrEmpty(patient.mrn) || 'No local identifier'
  return (
    <section className="intake-case-context" aria-label="Current case context">
      <div className="intake-case-identity">
        <span className="diagnostic-kicker">Current case</span>
        <strong>{caseName}</strong>
        <span className="mono">{localIdentifier}</span>
      </div>
      <div className="intake-case-facts">
        <ContextValue label="Primary" value={diagnosis.primary_site} />
        <ContextValue label="Stage group" value={staging.stage_group} />
        <ContextValue label="ER" value={biomarkers.er.status} />
        <ContextValue label="PR" value={biomarkers.pr.status} />
        <ContextValue label="HER2" value={biomarkers.her2.status} />
      </div>
      <div className="intake-case-state">
        <span className="case-state-dot" aria-hidden="true" />
        <span><strong>Awaiting evaluation</strong><small>Local record · unsaved</small></span>
      </div>
    </section>
  )
}

const WORKFLOW_SECTIONS = [
  { id: 'case-identity', number: '01', label: 'Case identity', optional: true },
  { id: 'diagnosis-pathology', number: '02', label: 'Diagnosis & pathology' },
  { id: 'specimen-trace', number: '03', label: 'Specimen & report' },
  { id: 'biomarker-profile', number: '04', label: 'Biomarker profile' },
  { id: 'stage-documentation', number: '05', label: 'Stage documentation' },
]

function isEntered(value) {
  return value !== UNKNOWN && value !== '' && value !== null && value !== undefined
}

function sectionProgress(diagnosticCase) {
  const { diagnosis, specimen, biomarkers, staging, patient } = diagnosticCase
  const values = {
    'case-identity': [patient.display_name, patient.mrn],
    'diagnosis-pathology': [diagnosis.primary_site, diagnosis.status, diagnosis.disease_type, diagnosis.histology, diagnosis.invasive, diagnosis.grade],
    'specimen-trace': [specimen.specimen_id, specimen.type, specimen.adequacy, specimen.collection_date, specimen.report_id, specimen.report_date, specimen.source_document],
    'biomarker-profile': [
      biomarkers.er.status, biomarkers.er.method, biomarkers.er.reported_at,
      biomarkers.pr.status, biomarkers.pr.method, biomarkers.pr.reported_at,
      biomarkers.her2.status, biomarkers.her2.method, biomarkers.her2.reported_at,
    ],
    'stage-documentation': [staging.status, staging.stage_group, staging.basis, staging.assessed_at],
  }
  return WORKFLOW_SECTIONS.map((section) => {
    const fields = values[section.id]
    const entered = fields.filter(isEntered).length
    return { ...section, entered, total: fields.length, complete: entered === fields.length }
  })
}

function WorkflowRail({ diagnosticCase }) {
  const progress = sectionProgress(diagnosticCase)
  const completed = progress.filter((section) => section.complete).length
  const coreComplete = progress.slice(1).every((section) => section.complete)
  return (
    <aside className="workflow-rail" aria-label="Diagnostic readiness workflow">
      <div className="workflow-rail-card">
        <span className="diagnostic-kicker">Review workflow</span>
        <h2>Record sections</h2>
        <div className="workflow-progress-copy">
          <strong>{completed} of {progress.length}</strong>
          <span>sections entered</span>
        </div>
        <progress value={completed} max={progress.length} aria-label={`${completed} of ${progress.length} sections entered`} />
        <nav className="workflow-steps" aria-label="Record sections">
          {progress.map((section) => (
            <a href={`#${section.id}`} key={section.id} className={section.complete ? 'is-complete' : ''}>
              <span className="workflow-step-number">{section.complete ? '✓' : section.number}</span>
              <span>
                <strong>{section.label}</strong>
                <small>{section.optional ? 'Reference only' : section.complete ? 'Entered' : `${section.entered} of ${section.total} entered`}</small>
              </span>
            </a>
          ))}
        </nav>
        <div className={`workflow-readiness ${coreComplete ? 'is-ready' : ''}`}>
          <span aria-hidden="true">{coreComplete ? '✓' : '!'}</span>
          <strong>{coreComplete ? 'Core record entered' : 'Core record needs data'}</strong>
          <small>Evaluation keeps unresolved values explicit.</small>
        </div>
        <button type="submit" className="workflow-evaluate-button" aria-label="Evaluate diagnostic readiness">Evaluate readiness <span>→</span></button>
      </div>
    </aside>
  )
}

function Section({ id, eyebrow, title, description, children }) {
  return (
    <section className="diagnostic-section" id={id}>
      <div className="diagnostic-section-head">
        <div>
          <span className="diagnostic-kicker">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        <p>{description}</p>
      </div>
      {children}
    </section>
  )
}

export default function DiagnosticIntake({
  diagnosticCase,
  onChange,
  onEvaluate,
  onLoadDemo,
  onLoadMolecularDemo,
  demoNotice,
}) {
  const { diagnosis, specimen, biomarkers, staging, patient } = diagnosticCase
  return (
    <form className="diagnostic-intake" onSubmit={(event) => { event.preventDefault(); onEvaluate() }}>
      <aside className="diagnostic-demo-panel" aria-label="Local diagnostic demo">
        <div className="demo-copy">
          <span className="diagnostic-kicker">LOCAL / SYNTHETIC</span>
          <strong>Newly diagnosed breast-cancer diagnostic readiness</strong>
          <p>Fictional FHIR data is adapted locally into the diagnostic case model. This Synthetic FHIR fixture uses no EHR, network, or patient record.</p>
        </div>
        <div className="demo-actions">
          <button type="button" className="btn-demo-primary" onClick={onLoadDemo}>Load synthetic diagnostic case</button>
          {onLoadMolecularDemo && (
            <button type="button" className="btn-demo-secondary" onClick={onLoadMolecularDemo}>Load synthetic D5 / ESR1 demo</button>
          )}
        </div>
        {demoNotice && <p className="demo-status" role="status">{demoNotice}</p>}
      </aside>

      <CaseContextBar diagnosticCase={diagnosticCase} />

      <div className="diagnostic-intake-intro">
        <div>
          <span className="diagnostic-kicker">PATHWAY 01 · DOCUMENTATION REVIEW</span>
          <h2>Prepare the record for review</h2>
          <p>Work through five focused sections. Enter only facts documented in the record; unknown and pending values remain visible in the final report.</p>
        </div>
        <div className="intake-contract">
          <span>OUTPUT</span>
          <strong>5 independent checks</strong>
          <small>with field-level trace</small>
        </div>
      </div>

      <div className="diagnostic-workflow-layout">
        <WorkflowRail diagnosticCase={diagnosticCase} />
        <div className="diagnostic-workflow-content">
          <Section
            id="case-identity"
            eyebrow="01 · IDENTITY"
            title="Case identity"
            description="Display-only context. It is never used to determine readiness."
          >
        <div className="diagnostic-field-grid two-col">
          <TextField label="Display name" path="patient.display_name" value={patient.display_name} onChange={onChange} />
          <TextField label="MRN / local identifier" path="patient.mrn" value={patient.mrn} onChange={onChange} />
        </div>
      </Section>

      <Section
        id="diagnosis-pathology"
        eyebrow="02 · PATHOLOGY"
        title="Diagnosis and pathology"
        description="Enter the explicit report values. No diagnosis, histology, invasion, or grade is inferred."
      >
        <div className="diagnostic-field-grid three-col">
          <SelectField label="Primary site" path="diagnosis.primary_site" value={diagnosis.primary_site} options={['BREAST', 'OTHER']} onChange={onChange} />
          <SelectField label="Diagnosis status" path="diagnosis.status" value={diagnosis.status} options={[{ value: 'CONFIRMED', label: 'Confirmed' }, { value: 'NOT_CONFIRMED', label: 'Not confirmed' }]} onChange={onChange} />
          <SelectField label="Disease type" path="diagnosis.disease_type" value={diagnosis.disease_type} options={[{ value: 'INVASIVE_CARCINOMA', label: 'Invasive carcinoma' }, { value: 'DCIS', label: 'DCIS' }, { value: 'OTHER', label: 'Other' }]} onChange={onChange} />
          <SelectField label="Histology" path="diagnosis.histology" value={diagnosis.histology} options={[{ value: 'IDC', label: 'Invasive ductal carcinoma' }, { value: 'ILC', label: 'Invasive lobular carcinoma' }, { value: 'OTHER', label: 'Other / not specified' }]} onChange={onChange} />
          <BooleanField label="Invasive status" path="diagnosis.invasive" value={diagnosis.invasive} onChange={onChange} />
          <SelectField label="Histologic grade" path="diagnosis.grade" value={diagnosis.grade} options={['1', '2', '3']} onChange={onChange} />
        </div>
      </Section>

      <Section
        id="specimen-trace"
        eyebrow="03 · SPECIMEN"
        title="Specimen and report trace"
        description="Tie the reported findings to a specific specimen and source document."
      >
        <div className="diagnostic-field-grid three-col">
          <TextField label="Specimen identifier" path="specimen.specimen_id" value={specimen.specimen_id} onChange={onChange} />
          <SelectField label="Specimen type" path="specimen.type" value={specimen.type} options={[{ value: 'CORE_BIOPSY', label: 'Core biopsy' }, { value: 'EXCISION', label: 'Surgical excision' }, { value: 'FNA', label: 'Fine-needle aspiration' }, { value: 'OTHER', label: 'Other' }]} onChange={onChange} />
          <SelectField label="Tissue adequacy" path="specimen.adequacy" value={specimen.adequacy} options={[{ value: 'ADEQUATE', label: 'Adequate' }, { value: 'LIMITED', label: 'Limited' }, { value: 'INSUFFICIENT', label: 'Insufficient' }, { value: 'EXHAUSTED', label: 'Exhausted' }]} onChange={onChange} />
          <TextField label="Collection date" path="specimen.collection_date" value={specimen.collection_date} onChange={onChange} type="date" />
          <TextField label="Report identifier" path="specimen.report_id" value={specimen.report_id} onChange={onChange} />
          <TextField label="Report date" path="specimen.report_date" value={specimen.report_date} onChange={onChange} type="date" />
          <SelectField label="Source document" path="specimen.source_document" value={specimen.source_document} options={[{ value: 'PATHOLOGY_REPORT', label: 'Pathology report' }, { value: 'BIOPSY_REPORT', label: 'Biopsy report' }, { value: 'OTHER', label: 'Other' }]} onChange={onChange} />
          <BooleanField label="Archival block available" path="specimen.archival_block_available" value={specimen.archival_block_available} onChange={onChange} hint="Recorded fact only; suitability is not inferred." />
        </div>
      </Section>

      <Section
        id="biomarker-profile"
        eyebrow="04 · BIOMARKERS"
        title="Core receptor profile"
        description="Keep result, method, quantitative detail, and interpretive flags separate."
      >
        <div className="biomarker-grid">
          <BiomarkerCard name="ER" path="biomarkers.er" value={biomarkers.er} onChange={onChange} showPercent />
          <BiomarkerCard name="PR" path="biomarkers.pr" value={biomarkers.pr} onChange={onChange} showPercent />
          <BiomarkerCard name="HER2" path="biomarkers.her2" value={biomarkers.her2} onChange={onChange} showHer2 />
        </div>
      </Section>

      <Section
        id="stage-documentation"
        eyebrow="05 · STAGING"
        title="Stage documentation"
        description="Record the documented stage and supporting components. Concordance never calculates stage."
      >
        <div className="diagnostic-field-grid three-col">
          <SelectField label="Staging status" path="staging.status" value={staging.status} options={[{ value: 'DOCUMENTED', label: 'Documented' }, { value: 'PENDING', label: 'Pending' }]} onChange={onChange} />
          <SelectField label="Stage group" path="staging.stage_group" value={staging.stage_group} options={['I', 'II', 'III', 'IV']} onChange={onChange} />
          <SelectField label="Basis" path="staging.basis" value={staging.basis} options={[{ value: 'CLINICAL', label: 'Clinical' }, { value: 'PATHOLOGIC', label: 'Pathologic' }]} onChange={onChange} />
          <TextField label="T category" path="staging.t_category" value={staging.t_category} onChange={onChange} />
          <TextField label="N category" path="staging.n_category" value={staging.n_category} onChange={onChange} />
          <TextField label="M category" path="staging.m_category" value={staging.m_category} onChange={onChange} />
          <TextField label="Assessment date" path="staging.assessed_at" value={staging.assessed_at} onChange={onChange} type="date" />
        </div>
        <div className="diagnostic-note diagnostic-note-neutral"><strong>Boundary:</strong> T/N/M values are displayed as supplied. A complete component set does not cause Concordance to infer a stage group.</div>
      </Section>

      <div className="diagnostic-intake-actions">
        <div>
          <span className="diagnostic-kicker">BEFORE YOU EVALUATE</span>
          <p>Nothing is evaluated until you press Evaluate. Unknown, pending, not-performed, and indeterminate values remain visible in the report.</p>
        </div>
        <button type="submit" className="btn-diagnostic-evaluate" aria-label="Evaluate diagnostic readiness">Evaluate readiness <span>→</span></button>
      </div>
        </div>
      </div>
    </form>
  )
}
