export const SUBTYPE_LABELS = {
  tbd: 'Newly diagnosed (subtype TBD)',
  hrpos: 'HR+ / HER2−',
  her2pos: 'HER2+',
  tnbc: 'Triple-negative',
}

function ScenarioLine({ profile }) {
  const tbd = profile.subtype === 'tbd'
  return (
    <div className="scenario-line">
      <b>{SUBTYPE_LABELS[profile.subtype]}</b>
      {!tbd && (
        <>
          {' '}
          · {profile.stage === 'early' ? 'early / resectable' : 'advanced / metastatic'}
          {' '}
          · {profile.treatment_status === 'naive' ? 'treatment-naive' : 'progressed'}
          {' '}
          · {profile.tissue_availability === 'limited' ? 'limited tissue' : 'adequate tissue'}
        </>
      )}
    </div>
  )
}

export default ScenarioLine
