function SegmentedControl({ options, value, onChange, disabled }) {
  return (
    <div className={`seg${disabled ? ' disabled' : ''}`}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={value === opt.value ? 'on' : ''}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export default SegmentedControl
