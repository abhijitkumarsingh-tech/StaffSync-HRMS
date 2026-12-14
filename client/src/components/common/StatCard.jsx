const StatCard = ({ title, value, subtitle, icon, color = 'navy' }) => {
  const toneStyles = {
    navy: {
      bg: 'rgba(96, 165, 250, 0.14)',
      border: 'rgba(96, 165, 250, 0.28)',
      text: '#60a5fa',
    },
    teal: {
      bg: 'rgba(16, 185, 129, 0.15)',
      border: 'rgba(16, 185, 129, 0.32)',
      text: '#34d399',
    },
    success: {
      bg: 'rgba(34, 197, 94, 0.15)',
      border: 'rgba(34, 197, 94, 0.3)',
      text: '#4ade80',
    },
    warning: {
      bg: 'rgba(245, 158, 11, 0.15)',
      border: 'rgba(245, 158, 11, 0.3)',
      text: '#fbbf24',
    },
    danger: {
      bg: 'rgba(239, 68, 68, 0.15)',
      border: 'rgba(239, 68, 68, 0.3)',
      text: '#f87171',
    },
    info: {
      bg: 'rgba(56, 189, 248, 0.15)',
      border: 'rgba(56, 189, 248, 0.3)',
      text: '#38bdf8',
    },
  };

  const tone = toneStyles[color] || toneStyles.navy;

  return (
    <div className="ss-stat-card">
      <div className="d-flex align-items-start justify-content-between gap-3">
        <div>
          <p className="text-muted small fw-semibold mb-1">{title}</p>
          <h3 className="fw-bold mb-1 ss-page-title" style={{ letterSpacing: '-0.02em' }}>
            {value}
          </h3>
          {subtitle && <span className="text-muted small">{subtitle}</span>}
        </div>
        <div
          className="ss-stat-icon"
          style={{
            backgroundColor: tone.bg,
            color: tone.text,
            border: `1px solid ${tone.border}`,
          }}
        >
          <i className={`bi ${icon}`} />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
