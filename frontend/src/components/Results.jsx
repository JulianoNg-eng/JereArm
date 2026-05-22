const MONO = { fontFamily: "'Courier New', monospace" }

function ratingColor(rating) {
  if (rating === 'too risky') return '#f44336'
  if (rating === 'acceptable') return '#ff9800'
  if (rating === 'good') return '#4caf50'
  return '#4fc3f7' // oversized
}

export default function Results({ results }) {
  return (
    <div className="panel">
      <div className="panel-title">Analysis Results</div>

      {!results ? (
        <div style={{ ...MONO, color: '#555', fontSize: 13, padding: '8px 0' }}>
          Configure your arm and results will appear here.
        </div>
      ) : (
        <div>
          {/* Joint rows */}
          <div style={{ marginBottom: 16 }}>
            {/* Header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '70px 55px 130px 130px 100px 90px',
              gap: 8,
              padding: '4px 8px',
              borderBottom: '1px solid #3a3a3a',
              ...MONO,
              fontSize: 11,
              color: '#666',
            }}>
              <span>Joint</span>
              <span>Status</span>
              <span>Required</span>
              <span>Motor Out</span>
              <span>Margin</span>
              <span>Rating</span>
            </div>

            {results.joints.map(r => (
              <div
                key={r.joint}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '70px 55px 130px 130px 100px 90px',
                  gap: 8,
                  padding: '6px 8px',
                  borderBottom: '1px solid #2e2e2e',
                  background: r.passes ? 'transparent' : 'rgba(244,67,54,0.08)',
                  ...MONO,
                  fontSize: 13,
                }}
              >
                <span style={{ color: '#aaa' }}>Joint {r.joint}</span>
                <span style={{ color: r.passes ? '#4caf50' : '#f44336', fontWeight: 600 }}>
                  {r.passes ? 'PASS' : 'FAIL'}
                </span>
                <span>{r.required_torque.toFixed(2)} Nm</span>
                <span>{r.effective_torque.toFixed(2)} Nm</span>
                <span style={{ color: r.margin < 20 ? '#f44336' : r.margin < 50 ? '#ff9800' : '#4caf50' }}>
                  {r.margin.toFixed(1)}%
                </span>
                <span style={{ color: ratingColor(r.rating) }}>{r.rating}</span>
              </div>
            ))}
          </div>

          {/* Max payload section */}
          <div>
            <div style={{ ...MONO, fontSize: 11, color: '#555', padding: '4px 8px', marginBottom: 4 }}>
              -- Max payload headroom (extra mass at tip of arm) --
            </div>
            {results.payload.per_joint.map(r => (
              <div key={r.joint} style={{ ...MONO, fontSize: 13, padding: '3px 8px', color: '#aaa' }}>
                {r.can_support
                  ? <>Joint {r.joint}: up to <span style={{ color: '#e0e0e0' }}>{r.max_load === null ? '∞' : r.max_load.toFixed(2) + ' kg'}</span></>
                  : <>Joint {r.joint}: <span style={{ color: '#f44336' }}>overloaded by {r.overload_torque.toFixed(2)} Nm</span></>
                }
              </div>
            ))}
            <div style={{ ...MONO, fontSize: 13, padding: '8px 8px 2px', color: '#e0e0e0', fontWeight: 600 }}>
              Limiting joint: J{results.payload.limiting_joint}
              {' '}&mdash;{' '}
              max payload <span style={{ color: '#4caf50' }}>{results.payload.max_load === null ? '∞' : results.payload.max_load.toFixed(2) + ' kg'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
