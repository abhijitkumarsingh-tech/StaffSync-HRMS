import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncements,
  updateAnnouncement,
} from '../../services/announcementService';
import { extractErrorMessage } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';

const CATEGORIES = ['General', 'Policy', 'Event', 'Holiday', 'Urgent'];
const INITIAL_FORM = {
  title: '',
  description: '',
  category: 'General',
  isImportant: false,
};

const AnnouncementsPage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isHR = user?.role === 'hr';

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [importantOnly, setImportantOnly] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAnnouncements({
        search: debouncedSearch,
        category: categoryFilter,
        importantOnly: importantOnly ? 'true' : '',
      });
      setAnnouncements(data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, importantOnly, toast]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const openCreate = () => {
    setEditing(null);
    setForm(INITIAL_FORM);
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      title: item.title,
      description: item.description,
      category: item.category || 'General',
      isImportant: Boolean(item.isImportant),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      toast.error('Title and description are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = editing
        ? await updateAnnouncement(editing._id, form)
        : await createAnnouncement(form);
      toast.success(res.message);
      setShowModal(false);
      await loadAnnouncements();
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
      const res = await deleteAnnouncement(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      await loadAnnouncements();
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
              Announcements & Company News
            </h5>
            <p className="text-muted small mb-0">
              Stay updated with HR policies, events, and organization-wide notices.
            </p>
          </div>
          {isHR && (
            <button type="button" className="btn btn-teal fw-semibold" onClick={openCreate}>
              <i className="bi bi-megaphone-fill me-2" /> Publish Announcement
            </button>
          )}
        </div>

        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-light">
                <i className="bi bi-search text-muted" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search announcements..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <select
              className="form-select form-select-sm"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-md-4">
            <div className="form-check form-switch mb-0">
              <input
                id="importantFilter"
                className="form-check-input"
                type="checkbox"
                checked={importantOnly}
                onChange={(e) => setImportantOnly(e.target.checked)}
              />
              <label htmlFor="importantFilter" className="form-check-label small fw-medium">
                Important announcements only
              </label>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading announcements..." />
      ) : announcements.length === 0 ? (
        <div className="ss-card">
          <EmptyState
            icon="bi-megaphone"
            title="No announcements found"
            subtitle={isHR ? 'Publish your first company announcement.' : 'Check back later for updates.'}
          />
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {announcements.map((item) => {
            const author = item.createdBy?.employee
              ? `${item.createdBy.employee.firstName} ${item.createdBy.employee.lastName}`
              : item.createdBy?.email || 'HR Team';

            return (
              <div
                key={item._id}
                className="ss-card p-4"
                style={item.isImportant ? { borderLeft: '4px solid #dc2626' } : undefined}
              >
                <div className="d-flex flex-column flex-sm-row align-items-sm-start justify-content-between gap-2 mb-2">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      {item.isImportant && (
                        <span className="ss-badge ss-badge-danger">
                          <i className="bi bi-exclamation-circle-fill" /> Important
                        </span>
                      )}
                      <span className="ss-badge ss-badge-info">{item.category}</span>
                      <span className="text-muted small">
                        Published {new Date(item.publishedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h6 className="fw-bold mb-0 fs-5" style={{ color: '#0f294a' }}>
                      {item.title}
                    </h6>
                  </div>

                  {isHR && (
                    <div className="btn-group btn-group-sm flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => openEdit(item)}
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-secondary mb-3" style={{ whiteSpace: 'pre-line' }}>
                  {item.description}
                </p>

                <div className="text-muted small">
                  Posted by <strong className="text-dark">{author}</strong>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">
                {editing ? 'Edit Announcement' : 'Publish Announcement'}
              </h6>
              <button type="button" className="btn-close" onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSubmit}>
              <div className="ss-modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold">Title *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="row g-3 align-items-end">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Category</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <div className="form-check">
                      <input
                        id="isImportantCheck"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.isImportant}
                        onChange={(e) => setForm({ ...form, isImportant: e.target.checked })}
                      />
                      <label htmlFor="isImportantCheck" className="form-check-label small fw-semibold">
                        Mark as Important Notice
                      </label>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold">Description *</label>
                  <textarea
                    rows="5"
                    className="form-control form-control-sm"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    required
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
                  {submitting ? 'Publishing...' : editing ? 'Save Changes' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Announcement"
        message={`Delete announcement "${deleteTarget?.title}"?`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default AnnouncementsPage;
