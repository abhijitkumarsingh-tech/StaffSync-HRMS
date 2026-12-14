import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { forgotPassword } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPathByRole } from '../../utils/roleRouting';

const ForgotPasswordPage = () => {
  const { isAuthenticated, user } = useAuth();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await forgotPassword(trimmedEmail);
      setSuccessMessage(
        res?.message ||
          'If an active account with that email exists, a password reset link has been sent.'
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to process password reset request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ss-auth-wrapper">
      <div className="ss-auth-card p-4 p-sm-5" style={{ maxWidth: 520 }}>
        <div className="d-flex align-items-center justify-content-between mb-4">
          <div className="ss-brand-badge" style={{ color: '#0f294a' }}>
            <span className="ss-brand-icon">
              <i className="bi bi-layers-half" />
            </span>
            <span>StaffSync</span>
          </div>
          <Link to="/login" className="btn btn-sm btn-outline-secondary">
            Back to Sign In
          </Link>
        </div>

        <h4 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
          Forgot your password?
        </h4>
        <p className="text-muted small mb-4">
          Enter your work email address and we will send you a secure, single-use link to reset
          your password.
        </p>

        {error && (
          <div className="alert alert-danger py-2 px-3 small d-flex align-items-center gap-2">
            <i className="bi bi-exclamation-circle-fill" />
            <span>{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success py-2 px-3 small d-flex align-items-start gap-2">
            <i className="bi bi-check-circle-fill mt-1" />
            <div>
              <div className="fw-semibold">Check your inbox</div>
              <div>{successMessage}</div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label htmlFor="forgotEmail" className="form-label small fw-semibold">
              Work Email Address
            </label>
            <div className="input-group">
              <span className="input-group-text bg-light">
                <i className="bi bi-envelope text-muted" />
              </span>
              <input
                id="forgotEmail"
                type="email"
                className="form-control"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-teal w-100 py-2 fw-semibold"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" />
                Sending reset link...
              </>
            ) : (
              'Send Reset Link'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
