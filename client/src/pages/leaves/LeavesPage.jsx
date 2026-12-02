import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { applyLeave, cancelLeave, getLeaves, reviewLeave } from '../../services/leaveService';
import { extractErrorMessage } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import ConfirmModal from '../../components/common/ConfirmModal';

const LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Annual Leave', 'Emergency Leave'];

const LeavesPage = () => {
  const { user, employee, refreshProfile } = useAuth();
  const { toast } = useToast();
  const isReviewer = user?.role === 'hr' || user?.role === 'manager';

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState(isReviewer ? 'team' : 'mine');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Apply leave modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    leaveType: 'Casual Leave',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  // Review modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('Approved');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // Cancel confirmation
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        status: statusFilter,
        leaveType: typeFilter,
        scope: scope === 'mine' ? 'mine' : '',
      };
      const data = await getLeaves(params);
      setLeaves(data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, scope, toast]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const calculatedDays = useMemo(() => {
    if (!applyForm.startDate || !applyForm.endDate) return 0;
    const s = new Date(applyForm.startDate);
    const e = new Date(applyForm.endDate);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
    return Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  }, [applyForm.startDate, applyForm.endDate]);

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplyError('');

    if (!applyForm.startDate || !applyForm.endDate || !applyForm.reason.trim()) {
      setApplyError('Please select start date, end date, and enter a reason.');
      return;
    }

    if (calculatedDays <= 0) {
      setApplyError('End date cannot be earlier than start date.');
      return;
    }

    setApplying(true);
    try {
      const res = await applyLeave(applyForm);
      toast.success(res.message);
      setShowApplyModal(false);
      setApplyForm({ leaveType: 'Casual Leave', startDate: '', endDate: '', reason: '' });
      await loadLeaves();
    } catch (err) {
      setApplyError(extractErrorMessage(err));
    } finally {
      setApplying(false);
    }
  };

  const openReviewModal = (leave, decision) => {
    setReviewTarget(leave);
    setReviewDecision(decision);
    setReviewComment('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;

    if (reviewDecision === 'Rejected' && !reviewComment.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }

    setReviewing(true);
    try {
      const res = await reviewLeave(reviewTarget._id, {
        status: reviewDecision,
        reviewComment: reviewComment.trim(),
      });
      toast.success(res.message);
      setReviewTarget(null);
      await loadLeaves();
      await refreshProfile();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setReviewing(false);
    }
  };

  const handleCancelLeave = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await cancelLeave(cancelTarget._id);
      toast.success(res.message);
      setCancelTarget(null);
      await loadLeaves();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const balance = employee?.leaveBalance || { casual: 0, sick: 0, annual: 0, emergency: 0 };

  return (
    <div className="d-flex flex-column gap-3">
      {/* Leave Balance Summary */}
      <div className="row g-3">
        {[
          { label: 'Casual Leave', days: balance.casual, color: '#0d9488' },
          { label: 'Sick Leave', days: balance.sick, color: '#3b82f6' },
          { label: 'Annual Leave', days: balance.annual, color: '#0f294a' },
          { label: 'Emergency Leave', days: balance.emergency, color: '#f59e0b' },
        ].map((item) => (
          <div key={item.label} className="col-6 col-lg-3">
            <div className="ss-card p-3 d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small fw-medium">{item.label}</div>
                <div className="fs-4 fw-bold" style={{ color: item.color }}>
                  {item.days} <span className="fs-6 fw-normal text-muted">days</span>
                </div>
              </div>
              <i className="bi bi-calendar2-check fs-4 text-muted opacity-50" />
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="ss-card p-3 p-md-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-3">
          <div>
            <h5 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
              Leave Applications & Approvals
            </h5>
            <p className="text-muted small mb-0">
              Submit leave requests, track approval status, and review team requests.
            </p>
          </div>

          <button
            type="button"
            className="btn btn-teal fw-semibold"
            onClick={() => {
              setApplyError('');
              setShowApplyModal(true);
            }}
          >
            <i className="bi bi-plus-lg me-1" /> Apply for Leave
          </button>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          {isReviewer ? (
            <div className="btn-group btn-group-sm">
              <button
                type="button"
                className={`btn ${scope === 'team' ? 'btn-navy' : 'btn-outline-secondary'}`}
                onClick={() => setScope('team')}
              >
                {user.role === 'hr' ? 'All Organization Requests' : 'Team Requests'}
              </button>
              <button
                type="button"
                className={`btn ${scope === 'mine' ? 'btn-navy' : 'btn-outline-secondary'}`}
                onClick={() => setScope('mine')}
              >
                My Leave History
              </button>
            </div>
          ) : (
            <span className="small fw-semibold text-muted">My Leave History</span>
          )}

          <div className="d-flex flex-wrap gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">All Leave Types</option>
              {LEAVE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Leaves Table */}
      <div className="ss-card overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Loading leave records..." />
        ) : leaves.length === 0 ? (
          <EmptyState
            icon="bi-calendar-x"
            title="No leave requests found"
            subtitle="Try changing filters or submit a new leave request."
          />
        ) : (
          <div className="table-responsive">
            <table className="table ss-table mb-0">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Dates & Duration</th>
                  <th>Reason & Comment</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave) => {
                  const isOwn =
                    employee && String(leave.employee?._id) === String(employee._id);
                  const canReview =
                    isReviewer &&
                    leave.status === 'Pending' &&
                    (user.role === 'hr' || !isOwn);

                  return (
                    <tr key={leave._id}>
                      <td>
                        <div className="fw-semibold">
                          {leave.employee?.firstName} {leave.employee?.lastName}
                        </div>
                        <div className="text-muted small">
                          {leave.employee?.employeeId}
                          {leave.department?.name ? ` • ${leave.department.name}` : ''}
                        </div>
                      </td>
                      <td>
                        <span className="fw-medium">{leave.leaveType}</span>
                      </td>
                      <td>
                        <div className="small fw-semibold">
                          {new Date(leave.startDate).toLocaleDateString()} –{' '}
                          {new Date(leave.endDate).toLocaleDateString()}
                        </div>
                        <div className="text-muted small">{leave.totalDays} day(s)</div>
                      </td>
                      <td style={{ maxWidth: 280 }}>
                        <div className="small text-dark">{leave.reason}</div>
                        {leave.reviewComment && (
                          <div className="small text-muted mt-1">
                            <strong>Reviewer note:</strong> {leave.reviewComment}
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={leave.status} />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          {canReview && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-success"
                                title="Approve"
                                onClick={() => openReviewModal(leave, 'Approved')}
                              >
                                <i className="bi bi-check-lg" />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                title="Reject"
                                onClick={() => openReviewModal(leave, 'Rejected')}
                              >
                                <i className="bi bi-x-lg" />
                              </button>
                            </>
                          )}
                          {isOwn && leave.status === 'Pending' && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              title="Withdraw Request"
                              onClick={() => setCancelTarget(leave)}
                            >
                              Cancel
                            </button>
                          )}
                          {!canReview && !(isOwn && leave.status === 'Pending') && (
                            <span className="text-muted small">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      {showApplyModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">Apply for Leave</h6>
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowApplyModal(false)}
              />
            </div>
            <form onSubmit={handleApplySubmit}>
              <div className="ss-modal-body d-flex flex-column gap-3">
                {applyError && <div className="alert alert-danger py-2 small mb-0">{applyError}</div>}

                <div>
                  <label className="form-label small fw-semibold">Leave Category *</label>
                  <select
                    className="form-select form-select-sm"
                    value={applyForm.leaveType}
                    onChange={(e) => setApplyForm({ ...applyForm, leaveType: e.target.value })}
                  >
                    {LEAVE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Start Date *</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={applyForm.startDate}
                      onChange={(e) => setApplyForm({ ...applyForm, startDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">End Date *</label>
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      min={applyForm.startDate || undefined}
                      value={applyForm.endDate}
                      onChange={(e) => setApplyForm({ ...applyForm, endDate: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="p-2 px-3 rounded-3 bg-light border d-flex justify-content-between align-items-center small">
                  <span className="text-muted">Calculated Duration:</span>
                  <span className="fw-bold text-dark">
                    {calculatedDays > 0 ? `${calculatedDays} day(s)` : 'Select valid dates'}
                  </span>
                </div>

                <div>
                  <label className="form-label small fw-semibold">Reason *</label>
                  <textarea
                    rows="3"
                    className="form-control form-control-sm"
                    placeholder="Briefly explain your leave request..."
                    value={applyForm.reason}
                    onChange={(e) => setApplyForm({ ...applyForm, reason: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 px-4 py-3 bg-light border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowApplyModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-teal btn-sm px-4" disabled={applying}>
                  {applying ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog ss-modal-sm">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">
                {reviewDecision === 'Approved' ? 'Approve Leave Request' : 'Reject Leave Request'}
              </h6>
              <button type="button" className="btn-close" onClick={() => setReviewTarget(null)} />
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="ss-modal-body d-flex flex-column gap-3">
                <div className="small bg-light p-3 rounded-3 border">
                  <div className="fw-semibold">
                    {reviewTarget.employee?.firstName} {reviewTarget.employee?.lastName}
                  </div>
                  <div className="text-muted">
                    {reviewTarget.leaveType} • {reviewTarget.totalDays} day(s)
                  </div>
                </div>
                <div>
                  <label className="form-label small fw-semibold">
                    {reviewDecision === 'Rejected' ? 'Rejection Reason *' : 'Approval Comment (Optional)'}
                  </label>
                  <textarea
                    rows="3"
                    className="form-control form-control-sm"
                    placeholder={
                      reviewDecision === 'Rejected'
                        ? 'Please specify why this request is rejected...'
                        : 'Optional note for the employee...'
                    }
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required={reviewDecision === 'Rejected'}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 px-4 py-3 bg-light border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setReviewTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn btn-sm px-4 ${reviewDecision === 'Approved' ? 'btn-success' : 'btn-danger'}`}
                  disabled={reviewing}
                >
                  {reviewing ? 'Processing...' : `Confirm ${reviewDecision}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(cancelTarget)}
        title="Withdraw Leave Request"
        message="Are you sure you want to cancel this pending leave application?"
        confirmText="Withdraw Request"
        loading={cancelling}
        onConfirm={handleCancelLeave}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};

export default LeavesPage;
