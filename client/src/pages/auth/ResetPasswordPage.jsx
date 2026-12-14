import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { resetPassword } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPathByRole } from '../../utils/roleRouting';

const ResetPasswordPage = () => {
  const { token } = useParams();
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Invalid or missing password reset token.');
      return;
    }

    if (password.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword(token, password);
      setDone(true);
      toast.success(res?.message || 'Password reset successfully!');
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(extractErrorMessage(err, 'Password reset token is invalid or has expired.'));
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
          Set a new password
        </h4>
        <p className="text-muted small mb-4">
          Choose a strong password (minimum 6 characters) for your StaffSync account.
        </p>

        {error && (
          <div className="alert alert-danger py-2 px-3 small">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-exclamation-circle-fill" />
              <span>{error}</span>
            </div>
            <div className="mt-2">
              <Link to="/forgot-password" className="alert-link">
                Request a new reset link →
              </Link>
            </div>
          </div>
        )}

        {done ? (
          <div className="alert alert-success py-3 px-3 small">
            <div className="fw-semibold mb-1">Password Reset Complete</div>
            <p className="mb-3">Your password has been updated. Redirecting to sign in...</p>
            <Link to="/login" className="btn btn-navy btn-sm">
              Sign In Now
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="newPassword" className="form-label small fw-semibold">
                New Password
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock text-muted" />
                </span>
                <input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                </button>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="confirmNewPassword" className="form-label small fw-semibold">
                Confirm New Password
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock-fill text-muted" />
                </span>
                <input
                  id="confirmNewPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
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
                  Updating password...
                </>
              ) : (
                'Reset Password'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordPage;
