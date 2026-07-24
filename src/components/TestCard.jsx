function TestCard({ test, onOpen }) {
  return (
    <div className={`node ${test.tier}`}>
      <div className="card">
        <div
          className="card-top"
          role="button"
          tabIndex={0}
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onOpen()
            }
          }}
        >
          <div className="card-left">
            <div className="order">
              <span className="pre">Order</span>
              {test.order}
            </div>
            <div className="detects">{test.detects}</div>
          </div>
          <div className="card-right">
            <span className={`tier ${test.tier}`}>{test.tier}</span>
            <span className="meta">
              {test.timing}
              <br />
              {test.modality}
            </span>
            <span className="chev">▶</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TestCard
