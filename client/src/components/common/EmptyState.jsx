const EmptyState = ({ icon = 'bi-inbox', title = 'No records found', subtitle, action }) => {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
        style={{
          width: 56,
          height: 56,
          backgroundColor: 'var(--ss-surface-2)',
          color: 'var(--ss-emerald-bright)',
          border: '1px solid var(--ss-border)',
        }}
      >
        <i className={`bi ${icon} fs-4`} />
      </div>
      <h6 className="fw-semibold ss-page-title mb-1">{title}</h6>
      {subtitle && <p className="text-muted small mb-3">{subtitle}</p>}
      {action}
    </div>
  );
};

export default EmptyState;
