import { UNKNOWN } from '../data/patientModel.js'
import { optionLabel } from './labels.js'

// A single intake field. No pre-selected clinical default: a field's value is
// UNKNOWN until the user explicitly chooses (brief T7). Every non-identity field
// offers an explicit "Unknown" control so unknown is a deliberate answer, not an
// accident. subtype is never rendered here — it is derived.

function Segmented({ field, fieldKey, options, value, onChange, allowUnknown, unknownLabel = 'Unknown' }) {
  const buttons = options.map((opt) => ({ v: opt.value ?? opt, label: opt.label ?? optionLabel(opt, field) }))
  if (allowUnknown) buttons.push({ v: UNKNOWN, label: unknownLabel })
  return (
    <div className="seg" role="group">
      {buttons.map((b) => (
        <button
          key={String(b.v)}
          type="button"
          className={`seg-btn${value === b.v ? ' is-active' : ''}${b.v === UNKNOWN ? ' seg-unknown' : ''}`}
          aria-pressed={value === b.v}
          onClick={() => onChange(fieldKey, b.v)}
        >
          {b.label}
        </button>
      ))}
    </div>
  )
}

export default function Field({ field, value, onChange }) {
  const { key, type, options, displayOnly } = field

  // Identity text/date fields: plain optional inputs, no unknown control.
  if (displayOnly && type === 'text') {
    return (
      <label className="field">
        <span className="field-label">{field.label}</span>
        <input className="input" type="text" value={value === UNKNOWN ? '' : value} onChange={(e) => onChange(key, e.target.value)} />
      </label>
    )
  }
  if (type === 'date' && displayOnly) {
    return (
      <label className="field">
        <span className="field-label">{field.label}</span>
        <input className="input" type="date" value={value === UNKNOWN ? '' : value} onChange={(e) => onChange(key, e.target.value)} />
      </label>
    )
  }

  if (type === 'boolean') {
    return (
      <div className="field">
        <span className="field-label">{field.label}</span>
        <Segmented
          fieldKey={key}
          options={[{ value: true, label: 'Yes' }, { value: false, label: 'No' }]}
          value={value}
          onChange={onChange}
          allowUnknown
          unknownLabel={field.unknownLabel}
        />
      </div>
    )
  }

  // Tick all that apply. Nothing ticked is the same as unknown, never "none".
  if (type === 'list' && options) {
    const chosen = Array.isArray(value) ? value : []
    const set = (next) => onChange(key, next.length ? options.filter((opt) => next.includes(opt)) : UNKNOWN)
    const all = chosen.length === options.length
    return (
      <div className="field field-wide" role="group" aria-label={field.label}>
        <span className="field-label">{field.label} <span className="field-note">({chosen.length} of {options.length} ticked)</span></span>
        <div className="tick-list">
          {options.map((opt) => (
            <label key={opt} className={`tick${chosen.includes(opt) ? ' is-active' : ''}`}>
              <input
                type="checkbox"
                checked={chosen.includes(opt)}
                onChange={() => set(chosen.includes(opt) ? chosen.filter((item) => item !== opt) : [...chosen, opt])}
              />
              {optionLabel(opt, field)}
            </label>
          ))}
          <button type="button" className="seg-btn seg-unknown" onClick={() => set(all ? [] : options)}>{all ? 'Clear' : 'Tick all'}</button>
        </div>
      </div>
    )
  }

  if (type === 'enum') {
    if (options.length <= 3) {
      return (
        <div className="field">
          <span className="field-label">{field.label}</span>
          <Segmented field={field} fieldKey={key} options={options} value={value} onChange={onChange} allowUnknown unknownLabel={field.unknownLabel} />
        </div>
      )
    }
    return (
      <label className="field">
        <span className="field-label">{field.label}</span>
        <select className="input" value={value} onChange={(e) => onChange(key, e.target.value)}>
          <option value={UNKNOWN}>{field.unknownLabel || 'Unknown'}</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>{optionLabel(opt, field)}</option>
          ))}
        </select>
      </label>
    )
  }

  if (type === 'integer' || type === 'decimal') {
    const isUnknown = value === UNKNOWN
    return (
      <div className="field">
        <span className="field-label">{field.label}</span>
        <div className="num-row">
          <input
            className="input num"
            type="number"
            step={type === 'decimal' ? '0.1' : '1'}
            value={isUnknown ? '' : value}
            placeholder="—"
            onChange={(e) => {
              const raw = e.target.value
              if (raw === '') return onChange(key, UNKNOWN)
              onChange(key, type === 'integer' ? parseInt(raw, 10) : parseFloat(raw))
            }}
          />
          <button type="button" className={`seg-btn seg-unknown${isUnknown ? ' is-active' : ''}`} onClick={() => onChange(key, UNKNOWN)}>
            Unknown
          </button>
        </div>
      </div>
    )
  }

  // list / date (non-identity) / fallback -> text, with explicit unknown.
  const isUnknown = value === UNKNOWN
  return (
    <div className="field">
      <span className="field-label">{field.label}</span>
      <div className="num-row">
        <input
          className="input"
          type={type === 'date' ? 'date' : 'text'}
          value={isUnknown ? '' : value}
          placeholder="—"
          onChange={(e) => onChange(key, e.target.value === '' ? UNKNOWN : e.target.value)}
        />
        <button type="button" className={`seg-btn seg-unknown${isUnknown ? ' is-active' : ''}`} onClick={() => onChange(key, UNKNOWN)}>
          Unknown
        </button>
      </div>
    </div>
  )
}
