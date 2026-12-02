import { useToast } from '../../hooks/useToast';

const ICON_MAP = {
  success: 'bi-check-circle-fill text-success',
  danger: 'bi-exclamation-triangle-fill text-danger',
  warning: 'bi-exclamation-circle-fill text-warning',
  info: 'bi-info-circle-fill text-info',
};

const ToastContainer = () => {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="ss-toast-container">
      {toasts.map((item) => (
        <div
          key={item.id}
          className="bg-white border rounded-3 shadow-lg p-3 d-flex align-items-start gap-2"
          role="alert"
        >
          <i className={`bi ${ICON_MAP[item.type] || ICON_MAP.info} fs-5`} />
          <div className="flex-grow-1 small fw-medium text-dark">{item.message}</div>
          <button
            type="button"
            className="btn-close btn-sm"
            onClick={() => removeToast(item.id)}
            aria-label="Close"
          />
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;
