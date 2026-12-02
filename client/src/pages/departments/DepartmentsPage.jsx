import { useEffect, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import {
  createDepartment,
  deleteDepartment,
  getDepartments,
  updateDepartment,
} from '../../services/departmentService';
import { getManagersList } from '../../services/employeeService';
import { extractErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';
import StatusBadge from '../../components/common/StatusBadge';

const INITIAL_DEPT = { name: '', code: '', description: '', head: '', isActive: true };

const DepartmentsPage = () => {
  const { toast } = useToast();

  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState(INITIAL_DEPT);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const [depts, mgrs] = await Promise.all([getDepartments(), getManagersList()]);
      setDepartments(depts);
      setManagers(mgrs);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openCreate = () => {
    setEditingDept(null);
    setForm(INITIAL_DEPT);
    setShowModal(true);
  };

  const openEdit = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      head: dept.head?._id || '',
      isActive: dept.isActive,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Department name and code are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = editingDept
        ? await updateDepartment(editingDept._id, form)
        : await createDepartment(form);
      toast.success(res.message);
      setShowModal(false);
      await loadDepartments();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteDepartment(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      await loadDepartments();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="ss-card p-4 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
        <div>
          <h5 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
            Departments & Structure
          </h5>
          <p className="text-muted small mb-0">
            Organize teams into departments and assign department heads.
          </p>
        </div>
        <button type="button" className="btn btn-teal fw-semibold" onClick={openCreate}>
          <i className="bi bi-plus-lg me-1" /> New Department
        </button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading departments..." />
      ) : departments.length === 0 ? (
        <div className="ss-card">
          <EmptyState
            icon="bi-diagram-3"
            title="No departments configured"
            subtitle="Create your first department to organize employees."
          />
        </div>
      ) : (
        <div className="row g-3">
          {departments.map((dept) => (
            <div key={dept._id} className="col-md-6 col-xl-4">
              <div className="ss-card p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <div>
                      <span className="badge bg-light text-dark border mb-1">{dept.code}</span>
                      <h6 className="fw-bold mb-0">{dept.name}</h6>
                    </div>
                    <StatusBadge status={dept.isActive ? 'Active' : 'Inactive'} />
                  </div>
                  <p className="text-muted small mb-3">
                    {dept.description || 'No description provided.'}
                  </p>
                </div>

                <div className="pt-3 border-top">
                  <div className="d-flex justify-content-between small mb-2">
                    <span className="text-muted">Department Head</span>
                    <span className="fw-semibold">
                      {dept.head ? `${dept.head.firstName} ${dept.head.lastName}` : 'Unassigned'}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between small mb-3">
                    <span className="text-muted">Employees</span>
                    <span className="fw-semibold">
                      {dept.activeEmployees} active / {dept.totalEmployees} total
                    </span>
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary flex-fill"
                      onClick={() => openEdit(dept)}
                    >
                      <i className="bi bi-pencil me-1" /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => setDeleteTarget(dept)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">
                {editingDept ? 'Edit Department' : 'Create Department'}
              </h6>
              <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSubmit}>
              <div className="ss-modal-body d-flex flex-column gap-3">
                <div className="row g-3">
                  <div className="col-sm-8">
                    <label className="form-label small fw-semibold">Department Name *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Code *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm text-uppercase"
                      placeholder="ENG"
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-semibold">Department Head</label>
                  <select
                    className="form-select form-select-sm"
                    value={form.head}
                    onChange={(e) => setForm({ ...form, head: e.target.value })}
                  >
                    <option value="">-- Unassigned --</option>
                    {managers.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.firstName} {m.lastName} ({m.employeeId})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label small fw-semibold">Description</label>
                  <textarea
                    rows="3"
                    className="form-control form-control-sm"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 px-4 py-3 bg-light border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-teal btn-sm px-4" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Department"
        message={`Delete department "${deleteTarget?.name}"? Departments with assigned employees cannot be deleted.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default DepartmentsPage;
