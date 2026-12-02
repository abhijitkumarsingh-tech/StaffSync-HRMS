const StatCard = ({ title, value, subtitle, icon, color = 'navy' }) => {
  const toneStyles = {
    navy: { bg: '#e8eef5', text: '#0f294a' },
    teal: { bg: '#e6f7f5', text: '#0d9488' },
    success: { bg: '#dcfce7', text: '#15803d' },
    warning: { bg: '#fef3c7', text: '#b45309' },
    danger: { bg: '#fee2e2', text: '#b91c1c' },
    info: { bg: '#e0f2fe', text: '#0369a1' },
  };

  const tone = toneStyles[color] || toneStyles.navy;

  return (
    <div className="ss-stat-card">
      <div className="d-flex align-items-start justify-content-between gap-3">
        <div>
          <p className="text-muted small fw-semibold mb-1">{title}</p>
          <h3 className="fw-bold mb-1" style={{ color: '#0f294a', letterSpacing: '-0.02em' }}>
            {value}
          </h3>
          {subtitle && <span className="text-muted small">{subtitle}</span>}
        </div>
        <div className="ss-stat-icon" style={{ backgroundColor: tone.bg, color: tone.text }}>
          <i className={`bi ${icon}`} />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
