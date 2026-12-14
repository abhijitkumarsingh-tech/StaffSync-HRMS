import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import {
  createEmployee,
  createManager,
  deleteEmployee,
  getEmployees,
  getManagersList,
  updateEmployee,
} from '../../services/employeeService';
import { getDepartments } from '../../services/departmentService';
import { extractErrorMessage } from '../../services/api';
import { getLocalDateKey } from '../../utils/dateUtils';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmployeeProfileModal from './EmployeeProfileModal';

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  phone: '',
  address: '',
  department: '',
  designation: '',
  manager: '',
  joiningDate: getLocalDateKey(),
  role: 'employee',
  employmentStatus: 'Active',
};

const INITIAL_MANAGER_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  designation: '',
  department: '',
  employmentStatus: 'Active',
};

const EmployeesPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isHR = user?.role === 'hr';

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const employeeFormRef = useRef(null);

  const [showManagerModal, setShowManagerModal] = useState(false);
  const [managerForm, setManagerForm] = useState(INITIAL_MANAGER_FORM);
  const [managerSubmitting, setManagerSubmitting] = useState(false);
  const [managerFormError, setManagerFormError] = useState('');
  const managerFormRef = useRef(null);

  const [viewEmployee, setViewEmployee] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirmMode, setConfirmMode] = useState('deactivate');
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        search: debouncedSearch,
        department: deptFilter,
        status: statusFilter,
        role: roleFilter,
        sortBy,
        sortOrder,
      };
      const empData = await getEmployees(params);
      setEmployees(empData);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load employees.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, deptFilter, statusFilter, roleFilter, sortBy, sortOrder, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!isHR) return;
    Promise.all([getDepartments(), getManagersList()])
      .then(([depts, mgrs]) => {
        setDepartments(depts);
        setManagers(mgrs);
      })
      .catch(() => {});
  }, [isHR]);

  const openCreateModal = () => {
    setEditingEmp(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setShowFormModal(true);
  };

  const openEditModal = (emp) => {
    setEditingEmp(emp);
    setForm({
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      password: '',
      phone: emp.phone || '',
      address: emp.address || '',
      department: emp.department?._id || '',
      designation: emp.designation || '',
      manager: emp.manager?._id || '',
      joiningDate: emp.joiningDate ? emp.joiningDate.split('T')[0] : '',
      role: emp.user?.role || 'employee',
      employmentStatus: emp.employmentStatus || 'Active',
    });
    setFormError('');
    setShowFormModal(true);
  };

  const handleFormSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setFormError('');

    const phoneMissingOnCreate = !editingEmp && !form.phone.trim();
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || phoneMissingOnCreate || !form.designation.trim()) {
      setFormError('First name, last name, email, phone, and designation are required.');
      return;
    }

    if (!editingEmp && (!form.password || form.password.length < 6)) {
      setFormError('Initial password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingEmp) {
        const payload = { ...form };
        delete payload.password;
        const res = await updateEmployee(editingEmp._id, payload);
        toast.success(res.message);
      } else {
        const res = await createEmployee(form);
        toast.success(res.message);
      }
      setShowFormModal(false);
      await loadData();
      if (isHR) {
        const mgrs = await getManagersList();
        setManagers(mgrs);
      }
    } catch (err) {
      setFormError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
    }
  };

  const handleSaveEmployeeClick = async () => {
    if (employeeFormRef.current && !employeeFormRef.current.reportValidity()) {
      return;
    }
    await handleFormSubmit();
  };

  const openCreateManagerModal = () => {
    setManagerForm(INITIAL_MANAGER_FORM);
    setManagerFormError('');
    setShowManagerModal(true);
  };

  const handleCreateManagerSubmit = async () => {
    setManagerFormError('');

    if (
      !managerForm.firstName.trim() ||
      !managerForm.lastName.trim() ||
      !managerForm.email.trim() ||
      !managerForm.password ||
      !managerForm.designation.trim()
    ) {
      setManagerFormError('First name, last name, work email, password, and designation are required.');
      return;
    }

    if (managerForm.password.length < 6) {
      setManagerFormError('Password must be at least 6 characters long.');
      return;
    }

    setManagerSubmitting(true);
    try {
      const res = await createManager(managerForm);
      toast.success(res.message);
      setShowManagerModal(false);
      await loadData();
      if (isHR) {
        const mgrs = await getManagersList();
        setManagers(mgrs);
      }
    } catch (err) {
      setManagerFormError(extractErrorMessage(err));
    } finally {
      setManagerSubmitting(false);
    }
  };

  const handleSaveManagerClick = async () => {
    if (managerFormRef.current && !managerFormRef.current.reportValidity()) {
      return;
    }
    await handleCreateManagerSubmit();
  };

  const handleDeleteConfirm = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      const res = await deleteEmployee(confirmTarget._id, confirmMode === 'permanent');
      toast.success(res.message);
      setConfirmTarget(null);
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      {/* Header & Controls */}
      <div className="ss-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-3">
          <div>
            <h5 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
              {isHR ? 'Employee Directory' : 'Assigned Team Members'}
            </h5>
            <p className="text-muted small mb-0">
              {isHR
                ? 'Onboard staff, assign departments & reporting managers, and manage access.'
                : 'View details and employment profiles of your direct reports.'}
            </p>
          </div>
          {isHR && (
            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-navy fw-semibold"
                onClick={openCreateManagerModal}
              >
                <i className="bi bi-person-badge-fill me-2" />
                Create Manager
              </button>
              <button type="button" className="btn btn-teal fw-semibold" onClick={openCreateModal}>
                <i className="bi bi-person-plus-fill me-2" />
                Add Employee
              </button>
            </div>
          )}
        </div>

        {/* Search & Filters */}
        <div className="row g-2">
          <div className="col-md-4">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light">
                <i className="bi bi-search text-muted" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search name, ID, email, designation..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {isHR && (
            <div className="col-sm-6 col-md-2">
              <select
                className="form-select form-select-sm"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="col-sm-6 col-md-2">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
              <option value="Terminated">Terminated</option>
            </select>
          </div>

          {isHR && (
            <div className="col-sm-6 col-md-2">
              <select
                className="form-select form-select-sm"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="hr">HR</option>
                <option value="manager">Manager</option>
                <option value="employee">Employee</option>
              </select>
            </div>
          )}

          <div className="col-sm-6 col-md-2">
            <select
              className="form-select form-select-sm"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [by, ord] = e.target.value.split(':');
                setSortBy(by);
                setSortOrder(ord);
              }}
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="name:asc">Name (A-Z)</option>
              <option value="name:desc">Name (Z-A)</option>
              <option value="employeeId:asc">ID (Ascending)</option>
              <option value="joiningDate:desc">Recent Joiners</option>
            </select>
          </div>
        </div>
      </div>

      {/* Employee Table */}
      <div className="ss-card overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Fetching employee records..." />
        ) : employees.length === 0 ? (
          <EmptyState
            icon="bi-people"
            title="No employees match your criteria"
            subtitle={isHR ? 'Try adjusting filters or add a new employee.' : 'No team members assigned yet.'}
          />
        ) : (
          <div className="table-responsive">
            <table className="table ss-table mb-0">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>ID & Role</th>
                  <th>Department</th>
                  <th>Manager</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <div className="ss-avatar">
                          {emp.firstName?.[0]}
                          {emp.lastName?.[0]}
                        </div>
                        <div>
                          <div className="fw-semibold text-dark">
                            {emp.firstName} {emp.lastName}
                          </div>
                          <div className="text-muted small">{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="fw-semibold small">{emp.employeeId}</div>
                      <div className="text-muted small text-capitalize">
                        {emp.user?.role || 'employee'} • {emp.designation}
                      </div>
                    </td>
                    <td>
                      {emp.department ? (
                        <span className="fw-medium small">{emp.department.name}</span>
                      ) : (
                        <span className="text-muted small">Unassigned</span>
                      )}
                    </td>
                    <td>
                      {emp.manager ? (
                        <span className="small">
                          {emp.manager.firstName} {emp.manager.lastName}
                        </span>
                      ) : (
                        <span className="text-muted small">—</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={emp.employmentStatus} />
                    </td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          title="View Profile"
                          onClick={() => setViewEmployee(emp)}
                        >
                          <i className="bi bi-eye" />
                        </button>
                        {isHR && (
                          <>
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              title="Edit Employee"
                              onClick={() => openEditModal(emp)}
                            >
                              <i className="bi bi-pencil" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-warning"
                              title="Deactivate"
                              onClick={() => {
                                setConfirmMode('deactivate');
                                setConfirmTarget(emp);
                              }}
                            >
                              <i className="bi bi-person-slash" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              title="Delete Permanently"
                              onClick={() => {
                                setConfirmMode('permanent');
                                setConfirmTarget(emp);
                              }}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showFormModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog ss-modal-lg">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">
                {editingEmp ? `Edit Employee (${editingEmp.employeeId})` : 'Register New Employee'}
              </h6>
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowFormModal(false)}
                aria-label="Close"
              />
            </div>

            <form
              ref={employeeFormRef}
              onSubmit={(e) => e.preventDefault()}
              onKeyDown={handleFormKeyDown}
              className="d-flex flex-column flex-grow-1 overflow-hidden"
              style={{ minHeight: 0 }}
            >
              <div className="ss-modal-body">
                {formError && <div className="alert alert-danger py-2 small">{formError}</div>}
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">First Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Last Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Email *</label>
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                  {!editingEmp && (
                    <div className="col-sm-6">
                      <label className="form-label small fw-semibold">Initial Password *</label>
                      <input
                        type="password"
                        className="form-control form-control-sm"
                        placeholder="Minimum 6 characters"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        required
                      />
                    </div>
                  )}
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">
                      Phone {!editingEmp ? '*' : ''}
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      required={!editingEmp}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Designation *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Department</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                    >
                      <option value="">-- Select Department --</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Reporting Manager</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.manager}
                      onChange={(e) => setForm({ ...form, manager: e.target.value })}
                    >
                      <option value="">-- None --</option>
                      {managers
                        .filter((m) => !editingEmp || m._id !== editingEmp._id)
                        .map((m) => (
                          <option key={m._id} value={m._id}>
                            {m.firstName} {m.lastName} ({m.employeeId})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">System Role</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="hr">HR Admin</option>
                    </select>
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Employment Status</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.employmentStatus}
                      onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })}
                    >
                      <option value="Active">Active</option>
                      <option value="On Leave">On Leave</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Terminated">Terminated</option>
                    </select>
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Joining Date</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={form.joiningDate}
                      onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Address</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap justify-content-end gap-2 px-4 py-3 bg-light border-top flex-shrink-0">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowFormModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-teal btn-sm px-4"
                  disabled={submitting}
                  onClick={handleSaveEmployeeClick}
                >
                  {submitting ? 'Saving...' : 'Save Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Manager Modal (HR Only) */}
      {showManagerModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <div>
                <h6 className="mb-0 fw-bold">Create Manager Account</h6>
                <span className="text-muted small">
                  Role is automatically assigned as Manager
                </span>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowManagerModal(false)}
                aria-label="Close"
              />
            </div>

            <form
              ref={managerFormRef}
              onSubmit={(e) => e.preventDefault()}
              onKeyDown={handleFormKeyDown}
              className="d-flex flex-column flex-grow-1 overflow-hidden"
              style={{ minHeight: 0 }}
            >
              <div className="ss-modal-body">
                {managerFormError && (
                  <div className="alert alert-danger py-2 small">{managerFormError}</div>
                )}
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">First Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={managerForm.firstName}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, firstName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Last Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={managerForm.lastName}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, lastName: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Work Email *</label>
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      placeholder="manager@company.com"
                      value={managerForm.email}
                      onChange={(e) => setManagerForm({ ...managerForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Password *</label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      placeholder="Minimum 6 characters"
                      value={managerForm.password}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, password: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Designation *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., Engineering Manager"
                      value={managerForm.designation}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, designation: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Department</label>
                    <select
                      className="form-select form-select-sm"
                      value={managerForm.department}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, department: e.target.value })
                      }
                    >
                      <option value="">-- Select Department --</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name} ({d.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Employment Status *</label>
                    <select
                      className="form-select form-select-sm"
                      value={managerForm.employmentStatus}
                      onChange={(e) =>
                        setManagerForm({ ...managerForm, employmentStatus: e.target.value })
                      }
                    >
                      <option value="Active">Active</option>
                      <option value="On Leave">On Leave</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Terminated">Terminated</option>
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Assigned Role</label>
                    <div className="form-control form-control-sm bg-light d-flex align-items-center justify-content-between">
                      <span className="fw-semibold text-dark">Manager</span>
                      <StatusBadge status="manager" label="AUTO-ASSIGNED" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap justify-content-end gap-2 px-4 py-3 bg-light border-top flex-shrink-0">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowManagerModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-navy btn-sm px-4"
                  disabled={managerSubmitting}
                  onClick={handleSaveManagerClick}
                >
                  {managerSubmitting ? 'Creating...' : 'Create Manager'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <EmployeeProfileModal employee={viewEmployee} onClose={() => setViewEmployee(null)} />

      <ConfirmModal
        show={Boolean(confirmTarget)}
        title={confirmMode === 'permanent' ? 'Delete Employee Permanently' : 'Deactivate Employee'}
        message={
          confirmMode === 'permanent'
            ? `Permanently delete ${confirmTarget?.firstName} ${confirmTarget?.lastName} (${confirmTarget?.employeeId})? This removes their user account and cannot be undone.`
            : `Deactivate ${confirmTarget?.firstName} ${confirmTarget?.lastName}'s account? They will no longer be able to sign in.`
        }
        confirmText={confirmMode === 'permanent' ? 'Delete Forever' : 'Deactivate'}
        confirmVariant={confirmMode === 'permanent' ? 'danger' : 'warning'}
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
};

export default EmployeesPage;
