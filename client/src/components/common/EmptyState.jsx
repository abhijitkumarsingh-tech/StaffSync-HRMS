const EmptyState = ({ icon = 'bi-inbox', title = 'No records found', subtitle, action }) => {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle"
        style={{ width: 56, height: 56, backgroundColor: '#f1f5f9', color: '#64748b' }}
      >
        <i className={`bi ${icon} fs-4`} />
      </div>
      <h6 className="fw-semibold text-dark mb-1">{title}</h6>
      {subtitle && <p className="text-muted small mb-3">{subtitle}</p>}
      {action}
    </div>
  );
};

export default EmptyState;
