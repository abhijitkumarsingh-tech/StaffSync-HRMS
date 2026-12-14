import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import {
  cancelTrainingRegistration,
  createTraining,
  deleteTraining,
  getTrainingParticipants,
  getTrainings,
  registerForTraining,
  updateParticipationStatus,
  updateTraining,
} from '../../services/trainingService';
import { extractErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';

const INITIAL_TRAINING = {
  title: '',
  description: '',
  category: 'Technical',
  trainingDate: '',
  duration: '',
  instructor: '',
  location: '',
  maxParticipants: 30,
  status: 'Upcoming',
};

const TrainingPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isManagerOrHR = user?.role === 'hr' || user?.role === 'manager';

  const [trainings, setTrainings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');

  // Create/Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_TRAINING);
  const [submitting, setSubmitting] = useState(false);

  // Participants modal
  const [participantsTraining, setParticipantsTraining] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTrainings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTrainings({
        search: debouncedSearch,
        status: statusFilter,
      });
      setTrainings(data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    loadTrainings();
  }, [loadTrainings]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_TRAINING);
    setShowModal(true);
  };

  const openEdit = (tr) => {
    setEditing(tr);
    setForm({
      title: tr.title,
      description: tr.description,
      category: tr.category,
      trainingDate: tr.trainingDate ? tr.trainingDate.split('T')[0] : '',
      duration: tr.duration,
      instructor: tr.instructor || '',
      location: tr.location || '',
      maxParticipants: tr.maxParticipants || 30,
      status: tr.status || 'Upcoming',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.trainingDate || !form.duration.trim()) {
      toast.error('Please fill in all required training fields.');
      return;
    }

    const capacity = Number(form.maxParticipants);
    if (!Number.isFinite(capacity) || capacity < 1) {
      toast.error('Participant capacity must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = editing
        ? await updateTraining(editing._id, form)
        : await createTraining(form);
      toast.success(res.message);
      setShowModal(false);
      await loadTrainings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (trainingId) => {
    try {
      const res = await registerForTraining(trainingId);
      toast.success(res.message);
      await loadTrainings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCancelRegistration = async (trainingId) => {
    try {
      const res = await cancelTrainingRegistration(trainingId);
      toast.success(res.message);
      await loadTrainings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openParticipants = async (tr) => {
    setParticipantsTraining(tr);
    setLoadingParticipants(true);
    try {
      const list = await getTrainingParticipants(tr._id);
      setParticipants(list);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoadingParticipants(false);
    }
  };

  const handleParticipantStatusChange = async (registrationId, participationStatus) => {
    try {
      const res = await updateParticipationStatus(registrationId, { participationStatus });
      toast.success(res.message);
      setParticipants((prev) =>
        prev.map((p) => (p._id === registrationId ? res.data : p))
      );
      await loadTrainings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteTraining(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      await loadTrainings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <div className="ss-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-3">
          <div>
            <h5 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
              Training & Development Programs
            </h5>
            <p className="text-muted small mb-0">
              Explore upskilling programs, enroll in sessions, and track participation.
            </p>
          </div>
          {isManagerOrHR && (
            <button type="button" className="btn btn-teal fw-semibold" onClick={openCreate}>
              <i className="bi bi-plus-lg me-1" /> Create Training Program
            </button>
          )}
        </div>

        <div className="row g-2">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light">
                <i className="bi bi-search text-muted" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search title, category, instructor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Program Statuses</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading training programs..." />
      ) : trainings.length === 0 ? (
        <div className="ss-card">
          <EmptyState
            icon="bi-mortarboard"
            title="No training programs available"
            subtitle={isManagerOrHR ? 'Create a new training session for your team.' : 'Check back soon for upcoming sessions.'}
          />
        </div>
      ) : (
        <div className="row g-3">
          {trainings.map((tr) => {
            const isCreator =
              tr.createdBy && String(tr.createdBy._id || tr.createdBy) === String(user?.id);
            const canModify = user?.role === 'hr' || (user?.role === 'manager' && isCreator);

            return (
              <div key={tr._id} className="col-md-6 col-xl-4">
                <div className="ss-card p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span className="ss-badge ss-badge-info">{tr.category}</span>
                      <StatusBadge status={tr.status} />
                    </div>
                    <h6 className="fw-bold mb-2" style={{ color: '#0f294a' }}>
                      {tr.title}
                    </h6>
                    <p className="text-muted small mb-3">{tr.description}</p>

                    <div className="small d-flex flex-column gap-1 text-secondary mb-3">
                      <div>
                        <i className="bi bi-calendar-event me-2 text-muted" />
                        {new Date(tr.trainingDate).toLocaleDateString()} • {tr.duration}
                      </div>
                      <div>
                        <i className="bi bi-person-video3 me-2 text-muted" />
                        Instructor: <strong>{tr.instructor || 'Internal L&D'}</strong>
                      </div>
                      <div>
                        <i className="bi bi-geo-alt me-2 text-muted" />
                        {tr.location || 'Virtual'}
                      </div>
                      <div>
                        <i className="bi bi-people me-2 text-muted" />
                        Enrolled: <strong>{tr.registeredCount}</strong> / {tr.maxParticipants}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-top d-flex flex-column gap-2">
                    {tr.isRegistered ? (
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <StatusBadge
                          status={tr.myRegistration?.participationStatus || 'Registered'}
                        />
                        {tr.myRegistration?.participationStatus === 'Registered' &&
                          tr.status !== 'Completed' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => handleCancelRegistration(tr._id)}
                            >
                              Withdraw
                            </button>
                          )}
                      </div>
                    ) : (
                      tr.status !== 'Completed' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-teal w-100 fw-semibold"
                          disabled={tr.registeredCount >= tr.maxParticipants}
                          onClick={() => handleRegister(tr._id)}
                        >
                          {tr.registeredCount >= tr.maxParticipants
                            ? 'Program Full'
                            : 'Register Now'}
                        </button>
                      )
                    )}

                    {isManagerOrHR && (
                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary flex-fill"
                          onClick={() => openParticipants(tr)}
                        >
                          <i className="bi bi-people me-1" /> Participants ({tr.registeredCount})
                        </button>
                        {canModify && (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => openEdit(tr)}
                            >
                              <i className="bi bi-pencil" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setDeleteTarget(tr)}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Training Modal */}
      {showModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog ss-modal-lg">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">
                {editing ? 'Edit Training Program' : 'Create Training Program'}
              </h6>
              <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSave}>
              <div className="ss-modal-body">
                <div className="row g-3">
                  <div className="col-sm-8">
                    <label className="form-label small fw-semibold">Program Title *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Category *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Technical, Leadership..."
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Date *</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={form.trainingDate}
                      onChange={(e) => setForm({ ...form, trainingDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Duration *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g., 3 Hours"
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label small fw-semibold">Status</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                    >
                      <option value="Upcoming">Upcoming</option>
                      <option value="Ongoing">Ongoing</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div className="col-sm-5">
                    <label className="form-label small fw-semibold">Instructor</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.instructor}
                      onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                    />
                  </div>
                  <div className="col-sm-5">
                    <label className="form-label small fw-semibold">Location / Meeting Link</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                    />
                  </div>
                  <div className="col-sm-2">
                    <label className="form-label small fw-semibold">Capacity</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm"
                      value={form.maxParticipants}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          maxParticipants: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Description *</label>
                    <textarea
                      rows="3"
                      className="form-control form-control-sm"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      required
                    />
                  </div>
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
                  {submitting ? 'Saving...' : 'Save Training'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Participants Modal */}
      {participantsTraining && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog ss-modal-lg">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <div>
                <h6 className="mb-0 fw-bold">Participants — {participantsTraining.title}</h6>
                <span className="text-muted small">Track and update training participation</span>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setParticipantsTraining(null)}
              />
            </div>
            <div className="ss-modal-body">
              {loadingParticipants ? (
                <LoadingSpinner text="Loading participants..." />
              ) : participants.length === 0 ? (
                <EmptyState
                  icon="bi-people"
                  title="No participants registered yet"
                  subtitle="Employees can enroll directly from the training portal."
                />
              ) : (
                <div className="table-responsive">
                  <table className="table ss-table mb-0">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Department</th>
                        <th>Registered On</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {participants.map((reg) => (
                        <tr key={reg._id}>
                          <td>
                            <div className="fw-semibold">
                              {reg.employee?.firstName} {reg.employee?.lastName}
                            </div>
                            <div className="text-muted small">{reg.employee?.employeeId}</div>
                          </td>
                          <td>{reg.employee?.department?.name || 'Unassigned'}</td>
                          <td>{new Date(reg.registeredAt).toLocaleDateString()}</td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              style={{ width: 'auto' }}
                              value={reg.participationStatus}
                              onChange={(e) =>
                                handleParticipantStatusChange(reg._id, e.target.value)
                              }
                            >
                              <option value="Registered">Registered</option>
                              <option value="Attending">Attending</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="px-4 py-3 bg-light border-top text-end">
              <button
                type="button"
                className="btn btn-navy btn-sm px-4"
                onClick={() => setParticipantsTraining(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Training Program"
        message={`Delete "${deleteTarget?.title}" and all associated registrations?`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default TrainingPage;
