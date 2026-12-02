import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { updateMyProfile } from '../../services/employeeService';
import { changePassword } from '../../services/authService';
import { extractErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';

const ProfilePage = () => {
  const { user, employee, updateEmployeeState } = useAuth();
  const { toast } = useToast();

  const [profileForm, setProfileForm] = useState({
    phone: '',
    address: '',
    emergencyName: '',
    emergencyRelationship: '',
    emergencyPhone: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (employee) {
      setProfileForm({
        phone: employee.phone || '',
        address: employee.address || '',
        emergencyName: employee.emergencyContact?.name || '',
        emergencyRelationship: employee.emergencyContact?.relationship || '',
        emergencyPhone: employee.emergencyContact?.phone || '',
      });
    }
  }, [employee]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.phone.trim()) {
      toast.error('Phone number is required.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateMyProfile({
        phone: profileForm.phone.trim(),
        address: profileForm.address.trim(),
        emergencyContact: {
          name: profileForm.emergencyName.trim(),
          relationship: profileForm.emergencyRelationship.trim(),
          phone: profileForm.emergencyPhone.trim(),
        },
      });
      updateEmployeeState(res.data);
      toast.success(res.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!pwdForm.currentPassword || !pwdForm.newPassword) {
      toast.error('Please enter both current and new password.');
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setSavingPwd(true);
    try {
      const res = await changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success(res.message);
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="row g-4">
      {/* Identity Overview */}
      <div className="col-lg-4">
        <div className="ss-card p-4 text-center">
          <div className="ss-avatar ss-avatar-lg mx-auto mb-3">
            {employee ? `${employee.firstName?.[0] || ''}${employee.lastName?.[0] || ''}` : 'SS'}
          </div>
          <h5 className="fw-bold mb-1">
            {employee ? `${employee.firstName} ${employee.lastName}` : user?.email}
          </h5>
          <p className="text-muted small mb-2">{employee?.designation || 'Staff Member'}</p>
          <div className="d-flex justify-content-center gap-2 mb-3">
            <StatusBadge status={user?.role} label={user?.role?.toUpperCase()} />
            {employee?.employmentStatus && <StatusBadge status={employee.employmentStatus} />}
          </div>

          <div className="text-start border-top pt-3 small d-flex flex-column gap-2">
            <div className="d-flex justify-content-between">
              <span className="text-muted">Employee ID</span>
              <span className="fw-semibold">{employee?.employeeId || '—'}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Email</span>
              <span className="fw-semibold text-truncate ms-2">{user?.email}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Department</span>
              <span className="fw-semibold">{employee?.department?.name || 'Unassigned'}</span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Manager</span>
              <span className="fw-semibold">
                {employee?.manager
                  ? `${employee.manager.firstName} ${employee.manager.lastName}`
                  : 'None'}
              </span>
            </div>
            <div className="d-flex justify-content-between">
              <span className="text-muted">Joining Date</span>
              <span className="fw-semibold">
                {employee?.joiningDate
                  ? new Date(employee.joiningDate).toLocaleDateString()
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Editable Forms */}
      <div className="col-lg-8 d-flex flex-column gap-4">
        <div className="ss-card p-4">
          <h6 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
            Personal Contact Information
          </h6>
          <p className="text-muted small mb-3">
            Update your permitted personal contact and emergency details.
          </p>

          <form onSubmit={handleProfileSave}>
            <div className="row g-3">
              <div className="col-sm-6">
                <label className="form-label small fw-semibold">Phone Number *</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  required
                />
              </div>
              <div className="col-sm-6">
                <label className="form-label small fw-semibold">Address</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                />
              </div>
              <div className="col-sm-4">
                <label className="form-label small fw-semibold">Emergency Contact Name</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={profileForm.emergencyName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, emergencyName: e.target.value })
                  }
                />
              </div>
              <div className="col-sm-4">
                <label className="form-label small fw-semibold">Relationship</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={profileForm.emergencyRelationship}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, emergencyRelationship: e.target.value })
                  }
                />
              </div>
              <div className="col-sm-4">
                <label className="form-label small fw-semibold">Emergency Phone</label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  value={profileForm.emergencyPhone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, emergencyPhone: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="mt-3 text-end">
              <button type="submit" className="btn btn-teal btn-sm px-4" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Personal Info'}
              </button>
            </div>
          </form>
        </div>

        <div className="ss-card p-4">
          <h6 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
            Account Security
          </h6>
          <p className="text-muted small mb-3">Change your password to keep your account secure.</p>

          <form onSubmit={handlePasswordChange}>
            <div className="row g-3">
              <div className="col-sm-4">
                <label className="form-label small fw-semibold">Current Password *</label>
                <input
                  type="password"
                  className="form-control form-control-sm"
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  required
                />
              </div>
              <div className="col-sm-4">
                <label className="form-label small fw-semibold">New Password *</label>
                <input
                  type="password"
                  className="form-control form-control-sm"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  required
                />
              </div>
              <div className="col-sm-4">
                <label className="form-label small fw-semibold">Confirm Password *</label>
                <input
                  type="password"
                  className="form-control form-control-sm"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="mt-3 text-end">
              <button type="submit" className="btn btn-navy btn-sm px-4" disabled={savingPwd}>
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
