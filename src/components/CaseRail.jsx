import { getCancer } from '../cancers/index.js'
import { caseLabel } from '../data/caseLibrary.js'

const cancerLabel = (id) => getCancer(id)?.label || (id === 'another' ? 'Another cancer' : 'Cancer not chosen')

export default function CaseRail({ cases, activeId, onSelect, onNew, onDelete }) {
  return (
    <aside className="case-rail" aria-label="Saved patients">
      <div className="case-rail-head">
        <h2 className="case-rail-title">Patients</h2>
        <button type="button" className="btn-example btn-rail" onClick={onNew}>
          New
        </button>
      </div>
      {cases.length === 0 ? (
        <p className="case-rail-empty">No saved patients yet. Try an example or start typing.</p>
      ) : (
        <ul className="case-list">
          {cases.map((row) => (
            <li key={row.id}>
              <button
                type="button"
                className={`case-item${row.id === activeId ? ' is-active' : ''}`}
                onClick={() => onSelect(row.id)}
              >
                <span className="case-item-name">{caseLabel(row.patient)}</span>
                <span className="case-item-cancer">{cancerLabel(row.patient.cancer)}</span>
              </button>
              <button
                type="button"
                className="case-item-del"
                aria-label={`Delete ${caseLabel(row.patient)}`}
                onClick={() => onDelete(row.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  )
}
