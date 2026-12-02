const ConfirmModal = ({
  show,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!show) return null;

  return (
    <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
      <div className="ss-modal-dialog ss-modal-sm">
        <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
          <h6 className="mb-0 fw-bold">{title}</h6>
          <button
            type="button"
            className="btn-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close"
          />
        </div>
        <div className="ss-modal-body">
          <p className="mb-0 text-secondary">{message}</p>
        </div>
        <div className="d-flex justify-content-end gap-2 px-4 py-3 bg-light border-top">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm px-3"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant} btn-sm px-3`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
