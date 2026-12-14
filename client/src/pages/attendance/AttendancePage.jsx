import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import {
  checkIn,
  checkOut,
  getAttendanceRecords,
  getAttendanceReport,
  getTodayAttendance,
  markManualAttendance,
} from '../../services/attendanceService';
import { getEmployees } from '../../services/employeeService';
import { extractErrorMessage } from '../../services/api';
import { getLocalDateKey } from '../../utils/dateUtils';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

const AttendancePage = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const isHR = user?.role === 'hr';
  const isManagerOrHR = isHR || user?.role === 'manager';

  const [tab, setTab] = useState(isManagerOrHR ? 'records' : 'mine');
  const [todayRecord, setTodayRecord] = useState(null);
  const [records, setRecords] = useState([]);
  const [report, setReport] = useState(null);
  const [employeesList, setEmployeesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clocking, setClocking] = useState(false);

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [monthFilter, setMonthFilter] = useState(defaultMonth);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Manual attendance modal (HR)
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    employeeId: '',
    dateKey: getLocalDateKey(),
    status: 'Present',
    notes: '',
  });
  const [savingManual, setSavingManual] = useState(false);

  const loadToday = useCallback(async () => {
    try {
      const today = await getTodayAttendance();
      setTodayRecord(today);
    } catch {
      // Ignore
    }
  }, []);

  const loadTabContent = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'report' && isManagerOrHR) {
        const rep = await getAttendanceReport({ month: monthFilter });
        setReport(rep);
      } else {
        const params = {
          month: dateFilter ? '' : monthFilter,
          dateKey: dateFilter,
          status: statusFilter,
          scope: tab === 'mine' ? 'mine' : '',
        };
        const list = await getAttendanceRecords(params);
        setRecords(list);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, monthFilter, dateFilter, statusFilter, isManagerOrHR, toast]);

  useEffect(() => {
    loadToday();
  }, [loadToday]);

  useEffect(() => {
    loadTabContent();
  }, [loadTabContent]);

  useEffect(() => {
    if (isHR) {
      getEmployees({ status: 'Active' })
        .then(setEmployeesList)
        .catch(() => {});
    }
  }, [isHR]);

  const handleClock = async (action) => {
    setClocking(true);
    try {
      const res = action === 'in' ? await checkIn() : await checkOut();
      toast.success(res.message);
      await Promise.all([loadToday(), loadTabContent()]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setClocking(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualForm.employeeId || !manualForm.dateKey) {
      toast.error('Employee and date are required.');
      return;
    }
    setSavingManual(true);
    try {
      const res = await markManualAttendance(manualForm);
      toast.success(res.message);
      setShowManualModal(false);
      await Promise.all([loadToday(), loadTabContent()]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingManual(false);
    }
  };

  const exportReportCSV = () => {
    if (!report?.summary?.length) return;
    const headers = [
      'Employee ID',
      'Name',
      'Department',
      'Designation',
      'Present',
      'Late',
      'Absent',
      'Total Hours',
      'Attendance Rate (%)',
    ];
    const rows = report.summary.map((row) => [
      row.employeeId,
      `"${row.name}"`,
      `"${row.department}"`,
      `"${row.designation}"`,
      row.present,
      row.late,
      row.absent,
      row.totalHours,
      row.attendanceRate,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `staffsync-attendance-report-${report.month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="d-flex flex-column gap-3">
      {/* Daily Check-In / Check-Out Banner */}
      <div className="ss-card p-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <h5 className="fw-bold mb-1" style={{ color: '#0f294a' }}>
            Daily Attendance Tracker
          </h5>
          <p className="text-muted small mb-0">
            Today ({new Date().toLocaleDateString()}):{' '}
            {todayRecord ? (
              <>
                Status <StatusBadge status={todayRecord.status} />
                {todayRecord.checkIn && (
                  <span className="ms-2">
                    In:{' '}
                    <strong>
                      {new Date(todayRecord.checkIn).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>
                  </span>
                )}
                {todayRecord.checkOut && (
                  <span className="ms-2">
                    Out:{' '}
                    <strong>
                      {new Date(todayRecord.checkOut).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>{' '}
                    ({todayRecord.workHours}h)
                  </span>
                )}
              </>
            ) : (
              'Not checked in yet. Check-ins after 09:30 AM are marked Late.'
            )}
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {!todayRecord && (
            <button
              type="button"
              className="btn btn-teal fw-semibold"
              disabled={clocking}
              onClick={() => handleClock('in')}
            >
              <i className="bi bi-box-arrow-in-right me-1" />
              {clocking ? 'Checking In...' : 'Check In'}
            </button>
          )}
          {todayRecord && !todayRecord.checkOut && todayRecord.status !== 'Absent' && (
            <button
              type="button"
              className="btn btn-navy fw-semibold"
              disabled={clocking}
              onClick={() => handleClock('out')}
            >
              <i className="bi bi-box-arrow-right me-1" />
              {clocking ? 'Checking Out...' : 'Check Out'}
            </button>
          )}
          {isHR && (
            <button
              type="button"
              className="btn btn-outline-primary fw-semibold"
              onClick={() => setShowManualModal(true)}
            >
              <i className="bi bi-pencil-square me-1" /> Mark / Adjust Attendance
            </button>
          )}
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="ss-card p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="btn-group btn-group-sm">
          {isManagerOrHR && (
            <button
              type="button"
              className={`btn ${tab === 'records' ? 'btn-navy' : 'btn-outline-secondary'}`}
              onClick={() => setTab('records')}
            >
              {isHR ? 'All Attendance Logs' : 'Team Attendance'}
            </button>
          )}
          <button
            type="button"
            className={`btn ${tab === 'mine' ? 'btn-navy' : 'btn-outline-secondary'}`}
            onClick={() => setTab('mine')}
          >
            My Attendance History
          </button>
          {isManagerOrHR && (
            <button
              type="button"
              className={`btn ${tab === 'report' ? 'btn-navy' : 'btn-outline-secondary'}`}
              onClick={() => setTab('report')}
            >
              Monthly Summary Report
            </button>
          )}
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center">
          <input
            type="month"
            className="form-control form-control-sm"
            style={{ width: 'auto' }}
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(e.target.value);
              setDateFilter('');
            }}
          />
          {tab !== 'report' && (
            <>
              <input
                type="date"
                className="form-control form-control-sm"
                style={{ width: 'auto' }}
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                title="Filter specific date"
              />
              <select
                className="form-select form-select-sm"
                style={{ width: 'auto' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Absent">Absent</option>
              </select>
            </>
          )}
          {tab === 'report' && report?.summary?.length > 0 && (
            <button type="button" className="btn btn-sm btn-teal" onClick={exportReportCSV}>
              <i className="bi bi-download me-1" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Table / Report Content */}
      <div className="ss-card overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Loading attendance data..." />
        ) : tab === 'report' ? (
          !report?.summary?.length ? (
            <EmptyState
              icon="bi-file-earmark-bar-graph"
              title="No report data for selected month"
            />
          ) : (
            <div>
              <div className="p-3 bg-light border-bottom d-flex flex-wrap gap-3 small">
                <span>
                  Employees: <strong>{report.totals.employees}</strong>
                </span>
                <span className="text-success">
                  Present: <strong>{report.totals.present}</strong>
                </span>
                <span className="text-warning">
                  Late: <strong>{report.totals.late}</strong>
                </span>
                <span className="text-danger">
                  Absent: <strong>{report.totals.absent}</strong>
                </span>
              </div>
              <div className="table-responsive">
                <table className="table ss-table mb-0">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Department</th>
                      <th>Present</th>
                      <th>Late</th>
                      <th>Absent</th>
                      <th>Total Hours</th>
                      <th>Attendance Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.summary.map((row) => (
                      <tr key={row._id}>
                        <td>
                          <div className="fw-semibold">{row.name}</div>
                          <div className="text-muted small">
                            {row.employeeId} • {row.designation}
                          </div>
                        </td>
                        <td>{row.department}</td>
                        <td className="text-success fw-semibold">{row.present}</td>
                        <td className="text-warning fw-semibold">{row.late}</td>
                        <td className="text-danger fw-semibold">{row.absent}</td>
                        <td>{row.totalHours}h</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="progress flex-grow-1" style={{ height: 6, maxWidth: 90 }}>
                              <div
                                className="progress-bar"
                                style={{
                                  width: `${row.attendanceRate}%`,
                                  backgroundColor: '#0d9488',
                                }}
                              />
                            </div>
                            <span className="small fw-semibold">{row.attendanceRate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : records.length === 0 ? (
          <EmptyState
            icon="bi-clock"
            title="No attendance logs found"
            subtitle="Records appear once employees check in or HR marks attendance."
          />
        ) : (
          <div className="table-responsive">
            <table className="table ss-table mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>Check-In</th>
                  <th>Check-Out</th>
                  <th>Hours</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id}>
                    <td className="fw-semibold">{rec.dateKey}</td>
                    <td>
                      <div className="fw-semibold">
                        {rec.employee?.firstName} {rec.employee?.lastName}
                      </div>
                      <div className="text-muted small">
                        {rec.employee?.employeeId}
                        {rec.employee?.department?.name ? ` • ${rec.employee.department.name}` : ''}
                      </div>
                    </td>
                    <td>
                      {rec.checkIn
                        ? new Date(rec.checkIn).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </td>
                    <td>
                      {rec.checkOut
                        ? new Date(rec.checkOut).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '—'}
                    </td>
                    <td>{rec.workHours ? `${rec.workHours}h` : '—'}</td>
                    <td>
                      <StatusBadge status={rec.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* HR Manual Attendance Modal */}
      {showManualModal && (
        <div className="ss-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ss-modal-dialog ss-modal-sm">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-bold">Mark / Update Attendance</h6>
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowManualModal(false)}
              />
            </div>
            <form onSubmit={handleManualSubmit}>
              <div className="ss-modal-body d-flex flex-column gap-3">
                <div>
                  <label className="form-label small fw-semibold">Employee *</label>
                  <select
                    className="form-select form-select-sm"
                    value={manualForm.employeeId}
                    onChange={(e) => setManualForm({ ...manualForm, employeeId: e.target.value })}
                    required
                  >
                    <option value="">-- Select Employee --</option>
                    {employeesList.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label small fw-semibold">Date *</label>
                  <input
                    type="date"
                    className="form-control form-control-sm"
                    value={manualForm.dateKey}
                    onChange={(e) => setManualForm({ ...manualForm, dateKey: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label small fw-semibold">Status *</label>
                  <select
                    className="form-select form-select-sm"
                    value={manualForm.status}
                    onChange={(e) => setManualForm({ ...manualForm, status: e.target.value })}
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
                <div>
                  <label className="form-label small fw-semibold">Notes</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Optional remark..."
                    value={manualForm.notes}
                    onChange={(e) => setManualForm({ ...manualForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="d-flex justify-content-end gap-2 px-4 py-3 bg-light border-top">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={() => setShowManualModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-teal btn-sm px-4" disabled={savingManual}>
                  {savingManual ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
