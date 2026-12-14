import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getSetupStatus } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPathByRole } from '../../utils/roleRouting';

const LoginPage = () => {
  const { isAuthenticated, user, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((res) => {
        if (active && res && res.hasUsers === false) {
          setNeedsSetup(true);
        }
      })
      .catch(() => {
        // Backend check failed; user will see error on login if server is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const authData = await login({ email: form.email.trim(), password: form.password });
      const targetPath = getDashboardPathByRole(authData?.user?.role);
      toast.success('Welcome back to StaffSync!');
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ss-auth-wrapper">
      <div className="ss-auth-card row g-0">
        {/* Left Brand Panel */}
        <div className="col-lg-5 ss-auth-brand-panel d-none d-lg-flex">
          <div>
            <div className="ss-brand-badge text-white mb-4">
              <span className="ss-brand-icon">
                <i className="bi bi-layers-half" />
              </span>
              <span>StaffSync</span>
            </div>
            <h2 className="fw-bold mb-3" style={{ lineHeight: 1.25 }}>
              Modern People Operations, Unified.
            </h2>
            <p className="text-white-50 mb-4">
              Centralize employee records, attendance check-ins, leave approvals, announcements,
              and training programs with role-based access control.
            </p>
          </div>

          <div className="d-flex flex-column gap-3 small">
            <div className="d-flex align-items-center gap-2 text-white-50">
              <i className="bi bi-shield-lock-fill text-info fs-5" />
              <span>Role-based dashboards for HR, Managers & Employees</span>
            </div>
            <div className="d-flex align-items-center gap-2 text-white-50">
              <i className="bi bi-calendar-check-fill text-info fs-5" />
              <span>Real-time leave balances & overlap prevention</span>
            </div>
            <div className="d-flex align-items-center gap-2 text-white-50">
              <i className="bi bi-graph-up-arrow text-info fs-5" />
              <span>Live MongoDB analytics & attendance reports</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="col-lg-7 p-4 p-sm-5">
          <div className="d-lg-none mb-4">
            <div className="ss-brand-badge" style={{ color: '#0f294a' }}>
              <span className="ss-brand-icon">
                <i className="bi bi-layers-half" />
              </span>
              <span>StaffSync</span>
            </div>
          </div>

          <h3 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
            Sign in to your workspace
          </h3>
          <p className="text-muted small mb-4">
            Enter your organizational credentials to access your dashboard.
          </p>

          {needsSetup && (
            <div className="alert alert-info d-flex align-items-center justify-content-between gap-2 small">
              <div>
                <strong>First-time setup:</strong> No accounts exist yet in the database.
              </div>
              <Link to="/register" className="btn btn-sm btn-navy flex-shrink-0">
                Create HR Admin
              </Link>
            </div>
          )}

          {error && (
            <div className="alert alert-danger py-2 px-3 small d-flex align-items-center gap-2">
              <i className="bi bi-exclamation-circle-fill" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="loginEmail" className="form-label small fw-semibold">
                Work Email Address
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-envelope text-muted" />
                </span>
                <input
                  id="loginEmail"
                  type="email"
                  className="form-control"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label htmlFor="loginPassword" className="form-label small fw-semibold mb-0">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="small fw-semibold text-decoration-none"
                  style={{ color: '#0d9488' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock text-muted" />
                </span>
                <input
                  id="loginPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  autoComplete="current-password"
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

            <button
              type="submit"
              className="btn btn-teal w-100 py-2 fw-semibold"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-4 pt-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small text-muted">
            <span>New organization?</span>
            <Link to="/register" className="fw-semibold text-decoration-none" style={{ color: '#0d9488' }}>
              Initial HR Workspace Setup →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
