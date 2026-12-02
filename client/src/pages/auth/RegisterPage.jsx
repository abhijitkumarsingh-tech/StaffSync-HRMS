import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getSetupStatus } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import { getDashboardPathByRole } from '../../utils/roleRouting';

const RegisterPage = () => {
  const { isAuthenticated, user, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [hasUsers, setHasUsers] = useState(false);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    designation: 'HR Administrator',
    password: '',
    confirmPassword: '',
  });

  useEffect(() => {
    let active = true;
    getSetupStatus()
      .then((res) => {
        if (active) {
          setHasUsers(Boolean(res?.hasUsers));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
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

    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.password) {
      setError('Please complete all required fields.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const authData = await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || '000-000-0000',
        designation: form.designation.trim() || 'HR Administrator',
        password: form.password,
      });
      toast.success('HR Administrator account created!');
      navigate(getDashboardPathByRole(authData?.user?.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ss-auth-wrapper">
      <div className="ss-auth-card p-4 p-sm-5" style={{ maxWidth: 620 }}>
        <div className="d-flex align-items-center justify-content-between mb-4">
          <div className="ss-brand-badge" style={{ color: '#0f294a' }}>
            <span className="ss-brand-icon">
              <i className="bi bi-layers-half" />
            </span>
            <span>StaffSync Setup</span>
          </div>
          <Link to="/login" className="btn btn-sm btn-outline-secondary">
            Back to Login
          </Link>
        </div>

        {checking ? (
          <div className="text-center py-4 text-muted small">Checking workspace status...</div>
        ) : hasUsers ? (
          <div className="alert alert-warning mb-0">
            <h6 className="fw-bold mb-1">Workspace Already Initialized</h6>
            <p className="small mb-3">
              An HR Administrator already exists in this StaffSync workspace. New employee and
              manager accounts are provisioned securely by HR from the Employees directory.
            </p>
            <Link to="/login" className="btn btn-navy btn-sm">
              Go to Sign In
            </Link>
          </div>
        ) : (
          <>
            <h4 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
              Initialize HR Administrator Account
            </h4>
            <p className="text-muted small mb-4">
              Create the primary HR account to configure departments and onboard your team.
            </p>

            {error && <div className="alert alert-danger py-2 small">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">First Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Last Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Work Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Designation</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Confirm Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-teal w-100 mt-4 py-2 fw-semibold"
                disabled={submitting}
              >
                {submitting ? 'Creating Workspace...' : 'Create HR Admin Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default RegisterPage;
