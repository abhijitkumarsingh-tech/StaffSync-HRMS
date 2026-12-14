import StatusBadge from '../../components/common/StatusBadge';

const EmployeeProfileModal = ({ employee, onClose }) => {
  if (!employee) return null;

  return (
    <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
      <div className="ss-modal-dialog ss-modal-lg">
        <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
          <h6 className="mb-0 fw-bold">Employee Profile</h6>
          <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
        </div>

        <div className="ss-modal-body">
          <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-3 pb-4 border-bottom">
            <div className="ss-avatar ss-avatar-lg">
              {employee.firstName?.[0]}
              {employee.lastName?.[0]}
            </div>
            <div className="flex-grow-1">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <h5 className="fw-bold mb-0">
                  {employee.firstName} {employee.lastName}
                </h5>
                <StatusBadge status={employee.employmentStatus} />
                {employee.user?.role && (
                  <StatusBadge status={employee.user.role} label={employee.user.role.toUpperCase()} />
                )}
              </div>
              <p className="text-muted mb-0 small">
                {employee.designation} • <strong>{employee.employeeId}</strong>
              </p>
            </div>
          </div>

          <div className="row g-3 pt-4">
            <div className="col-md-6">
              <div className="p-3 ss-subcard h-100">
                <h6 className="fw-bold small text-uppercase text-muted mb-3">Contact Details</h6>
                <div className="small d-flex flex-column gap-2">
                  <div>
                    <span className="text-muted">Email:</span>{' '}
                    <span className="fw-medium">{employee.email}</span>
                  </div>
                  <div>
                    <span className="text-muted">Phone:</span>{' '}
                    <span className="fw-medium">{employee.phone || '—'}</span>
                  </div>
                  <div>
                    <span className="text-muted">Address:</span>{' '}
                    <span className="fw-medium">{employee.address || '—'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="p-3 ss-subcard h-100">
                <h6 className="fw-bold small text-uppercase text-muted mb-3">Organization Info</h6>
                <div className="small d-flex flex-column gap-2">
                  <div>
                    <span className="text-muted">Department:</span>{' '}
                    <span className="fw-medium">
                      {employee.department ? `${employee.department.name} (${employee.department.code})` : 'Unassigned'}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted">Reporting Manager:</span>{' '}
                    <span className="fw-medium">
                      {employee.manager
                        ? `${employee.manager.firstName} ${employee.manager.lastName} (${employee.manager.employeeId})`
                        : 'None'}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted">Joining Date:</span>{' '}
                    <span className="fw-medium">
                      {employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString() : '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12">
              <div className="p-3 ss-subcard">
                <h6 className="fw-bold small text-uppercase text-muted mb-2">Leave Balance</h6>
                <div className="row g-2 text-center">
                  {[
                    { label: 'Casual', val: employee.leaveBalance?.casual ?? 0 },
                    { label: 'Sick', val: employee.leaveBalance?.sick ?? 0 },
                    { label: 'Annual', val: employee.leaveBalance?.annual ?? 0 },
                    { label: 'Emergency', val: employee.leaveBalance?.emergency ?? 0 },
                  ].map((item) => (
                    <div key={item.label} className="col-6 col-sm-3">
                      <div
                        className="rounded-3 p-2 border"
                        style={{ backgroundColor: 'var(--ss-surface)' }}
                      >
                        <div className="fw-bold" style={{ color: 'var(--ss-emerald-bright)' }}>
                          {item.val}d
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {item.label}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 bg-light border-top text-end">
          <button type="button" className="btn btn-navy btn-sm px-4" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfileModal;
