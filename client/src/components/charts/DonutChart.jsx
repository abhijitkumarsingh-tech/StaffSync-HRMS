const PALETTE = ['#10b981', '#38bdf8', '#818cf8', '#f59e0b', '#ec4899', '#2dd4bf'];

const DonutChart = ({ segments = [], centerLabel = 'Total' }) => {
  const total = segments.reduce((sum, s) => sum + (s.value || 0), 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center gap-4">
      <div className="position-relative flex-shrink-0" style={{ width: 148, height: 148 }}>
        <svg viewBox="0 0 140 140" className="w-100 h-100" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="18"
          />
          {total > 0 &&
            segments.map((seg, idx) => {
              if (!seg.value) return null;
              const pct = seg.value / total;
              const dashLength = pct * circumference;
              const dashOffset = -cumulativePercent * circumference;
              cumulativePercent += pct;

              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color || PALETTE[idx % PALETTE.length]}
                  strokeWidth="18"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
        </svg>
        <div className="position-absolute top-50 start-50 translate-middle text-center">
          <div className="fw-bold fs-4 lh-1" style={{ color: 'var(--ss-text)' }}>
            {total}
          </div>
          <div className="text-muted" style={{ fontSize: '0.7rem' }}>
            {centerLabel}
          </div>
        </div>
      </div>

      <div className="flex-grow-1 w-100">
        {segments.length === 0 ? (
          <p className="text-muted small mb-0">No breakdown data yet.</p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {segments.map((seg, idx) => (
              <div
                key={seg.label}
                className="d-flex align-items-center justify-content-between small"
              >
                <span className="d-inline-flex align-items-center gap-2 text-secondary">
                  <span
                    className="rounded-circle d-inline-block"
                    style={{
                      width: 10,
                      height: 10,
                      backgroundColor: seg.color || PALETTE[idx % PALETTE.length],
                    }}
                  />
                  {seg.label}
                </span>
                <span className="fw-semibold" style={{ color: 'var(--ss-text)' }}>
                  {seg.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DonutChart;
