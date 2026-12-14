const LoadingSpinner = ({ fullScreen = false, text = 'Loading data...' }) => {
  const content = (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center">
      <div
        className="spinner-border mb-2"
        role="status"
        style={{ color: '#10b981', width: '2.25rem', height: '2.25rem' }}
      >
        <span className="visually-hidden">Loading...</span>
      </div>
      <span className="text-muted small fw-medium">{text}</span>
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className="min-vh-100 d-flex align-items-center justify-content-center"
        style={{ backgroundColor: 'var(--ss-bg)' }}
      >
        {content}
      </div>
    );
  }

  return content;
};

export default LoadingSpinner;
