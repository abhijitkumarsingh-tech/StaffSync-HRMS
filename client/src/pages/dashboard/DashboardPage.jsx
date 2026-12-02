import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { getDashboardStats } from '../../services/dashboardService';
import { checkIn, checkOut } from '../../services/attendanceService';
import { extractErrorMessage } from '../../services/api';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import AttendanceBarChart from '../../components/charts/AttendanceBarChart';
import DonutChart from '../../components/charts/DonutChart';

const DashboardPage = ({ portalRole }) => {
  const { user, employee } = useAuth();
  const { toast } = useToast();
  const activeRole = portalRole || user?.role;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clocking, setClocking] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboardStats(activeRole);
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard analytics.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [activeRole]);

  const handleQuickAttendance = async (action) => {
    setClocking(true);
    try {
      const res = action === 'in' ? await checkIn() : await checkOut();
      toast.success(res.message);
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setClocking(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading live dashboard analytics..." />;
  }

  if (error) {
    return (
      <div className="alert alert-danger d-flex align-items-center justify-content-between">
        <span>{error}</span>
        <button type="button" className="btn btn-sm btn-outline-danger" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const role = data.role || user?.role;

  return (
    <div className="d-flex flex-column gap-4">
      {/* Welcome Banner */}
      <div
        className="p-4 rounded-4 text-white d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3"
        style={{
          background: 'linear-gradient(120deg, #0f294a 0%, #134e5e 100%)',
        }}
      >
        <div>
          <span className="badge bg-white bg-opacity-25 text-white mb-2 text-uppercase">
            {role === 'hr' ? 'HR Control Center' : role === 'manager' ? 'Manager Workspace' : 'Employee Portal'}
          </span>
          <h4 className="fw-bold mb-1">
            Welcome back, {employee ? `${employee.firstName} ${employee.lastName}` : user?.email}
          </h4>
          <p className="mb-0 text-white-50 small">
            {employee?.designation || 'Team Member'}
            {employee?.department?.name ? ` • ${employee.department.name}` : ''}
            {employee?.employeeId ? ` • ID: ${employee.employeeId}` : ''}
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to="/attendance" className="btn btn-light btn-sm fw-semibold px-3">
            <i className="bi bi-clock me-1" /> Attendance
          </Link>
          <Link to="/leaves" className="btn btn-teal btn-sm fw-semibold px-3">
            <i className="bi bi-calendar-plus me-1" />
            {role === 'employee' ? 'Apply Leave' : 'Manage Leaves'}
          </Link>
        </div>
      </div>

      {/* HR DASHBOARD */}
      {role === 'hr' && (
        <>
          <div className="row g-3">
            <div className="col-sm-6 col-xl-4 col-xxl-2">
              <StatCard
                title="Total Employees"
                value={data.stats.totalEmployees}
                subtitle="Registered staff"
                icon="bi-people-fill"
                color="navy"
              />
            </div>
            <div className="col-sm-6 col-xl-4 col-xxl-2">
              <StatCard
                title="Active Employees"
                value={data.stats.activeEmployees}
                subtitle="Currently active"
                icon="bi-person-check-fill"
                color="teal"
              />
            </div>
            <div className="col-sm-6 col-xl-4 col-xxl-2">
              <StatCard
                title="Present Today"
                value={data.stats.presentToday}
                subtitle={`${data.stats.lateToday} late check-in(s)`}
                icon="bi-check-circle-fill"
                color="success"
              />
            </div>
            <div className="col-sm-6 col-xl-4 col-xxl-2">
              <StatCard
                title="Absent Today"
                value={data.stats.absentToday}
                subtitle="Not checked in"
                icon="bi-person-x-fill"
                color="danger"
              />
            </div>
            <div className="col-sm-6 col-xl-4 col-xxl-2">
              <StatCard
                title="Pending Leaves"
                value={data.stats.pendingLeaveRequests}
                subtitle="Awaiting review"
                icon="bi-hourglass-split"
                color="warning"
              />
            </div>
            <div className="col-sm-6 col-xl-4 col-xxl-2">
              <StatCard
                title="Departments"
                value={data.stats.totalDepartments}
                subtitle={`${data.stats.upcomingTrainings} active trainings`}
                icon="bi-diagram-3-fill"
                color="info"
              />
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-7">
              <div className="ss-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h6 className="fw-bold mb-0">7-Day Attendance Trend</h6>
                    <span className="text-muted small">Daily Present, Late, and Absent distribution</span>
                  </div>
                  <Link to="/attendance" className="btn btn-sm btn-outline-secondary">
                    Full Report
                  </Link>
                </div>
                <AttendanceBarChart data={data.attendanceTrend} />
              </div>
            </div>

            <div className="col-lg-5">
              <div className="ss-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h6 className="fw-bold mb-0">Headcount by Department</h6>
                    <span className="text-muted small">Active staff distribution</span>
                  </div>
                  <Link to="/departments" className="btn btn-sm btn-outline-secondary">
                    Manage
                  </Link>
                </div>
                <DonutChart
                  centerLabel="Active"
                  segments={(data.departmentDistribution || []).map((d) => ({
                    label: `${d.name} (${d.code})`,
                    value: d.count,
                  }))}
                />
              </div>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-7">
              <div className="ss-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Pending Leave Requests</h6>
                  <Link to="/leaves" className="small text-decoration-none fw-semibold" style={{ color: '#0d9488' }}>
                    Review all →
                  </Link>
                </div>
                {data.recentPendingLeaves?.length === 0 ? (
                  <EmptyState
                    icon="bi-calendar2-check"
                    title="No pending leave requests"
                    subtitle="All employee leave applications are up to date."
                  />
                ) : (
                  <div className="table-responsive">
                    <table className="table ss-table mb-0">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Type</th>
                          <th>Duration</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentPendingLeaves.map((leave) => (
                          <tr key={leave._id}>
                            <td>
                              <div className="fw-semibold">
                                {leave.employee?.firstName} {leave.employee?.lastName}
                              </div>
                              <div className="text-muted small">{leave.employee?.employeeId}</div>
                            </td>
                            <td>{leave.leaveType}</td>
                            <td>
                              {leave.totalDays} day(s)
                              <div className="text-muted small">
                                {new Date(leave.startDate).toLocaleDateString()}
                              </div>
                            </td>
                            <td>
                              <StatusBadge status={leave.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="col-lg-5">
              <AnnouncementsAndTrainingPanels
                announcements={data.recentAnnouncements}
                trainings={data.upcomingTrainingList}
              />
            </div>
          </div>
        </>
      )}

      {/* MANAGER DASHBOARD */}
      {role === 'manager' && (
        <>
          <div className="row g-3">
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Team Size"
                value={data.stats.totalTeamMembers}
                subtitle="Direct reports"
                icon="bi-people-fill"
                color="navy"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Team Present Today"
                value={data.stats.teamPresentToday}
                subtitle={`${data.stats.teamAbsentToday} absent / unmarked`}
                icon="bi-person-check-fill"
                color="teal"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Pending Team Leaves"
                value={data.stats.pendingLeaveRequests}
                subtitle="Needs approval"
                icon="bi-hourglass-split"
                color="warning"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Upcoming Trainings"
                value={data.stats.upcomingTrainings}
                subtitle={`${data.stats.teamTrainingRegistrations} team enrollments`}
                icon="bi-mortarboard-fill"
                color="info"
              />
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-5">
              <div className="ss-card p-4 h-100">
                <h6 className="fw-bold mb-3">Today's Team Attendance</h6>
                <DonutChart
                  centerLabel="Team"
                  segments={[
                    { label: 'Present', value: data.teamAttendanceBreakdown.present, color: '#0d9488' },
                    { label: 'Late', value: data.teamAttendanceBreakdown.late, color: '#f59e0b' },
                    { label: 'Absent', value: data.teamAttendanceBreakdown.absent, color: '#ef4444' },
                    { label: 'Not Marked', value: data.teamAttendanceBreakdown.notMarked, color: '#94a3b8' },
                  ]}
                />
              </div>
            </div>

            <div className="col-lg-7">
              <div className="ss-card p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Pending Team Leave Requests</h6>
                  <Link to="/leaves" className="small text-decoration-none fw-semibold" style={{ color: '#0d9488' }}>
                    Manage Leaves →
                  </Link>
                </div>
                {data.pendingTeamLeaves?.length === 0 ? (
                  <EmptyState
                    icon="bi-check2-all"
                    title="All caught up"
                    subtitle="No pending leave requests from your team."
                  />
                ) : (
                  <div className="table-responsive">
                    <table className="table ss-table mb-0">
                      <thead>
                        <tr>
                          <th>Team Member</th>
                          <th>Type</th>
                          <th>Dates</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.pendingTeamLeaves.map((leave) => (
                          <tr key={leave._id}>
                            <td className="fw-semibold">
                              {leave.employee?.firstName} {leave.employee?.lastName}
                            </td>
                            <td>{leave.leaveType}</td>
                            <td>
                              {new Date(leave.startDate).toLocaleDateString()} ({leave.totalDays}d)
                            </td>
                            <td>
                              <StatusBadge status={leave.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <AnnouncementsAndTrainingPanels
            announcements={data.recentAnnouncements}
            trainings={data.upcomingTrainingList}
            twoColumn
          />
        </>
      )}

      {/* EMPLOYEE DASHBOARD */}
      {role === 'employee' && (
        <>
          <div className="row g-3">
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Annual Leave Balance"
                value={`${data.stats.leaveBalance.annual} days`}
                subtitle={`Casual: ${data.stats.leaveBalance.casual}d • Sick: ${data.stats.leaveBalance.sick}d`}
                icon="bi-calendar2-heart"
                color="teal"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Pending Leave Requests"
                value={data.stats.pendingLeaveRequests}
                subtitle={`Emergency balance: ${data.stats.leaveBalance.emergency}d`}
                icon="bi-hourglass-split"
                color="warning"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Monthly Attendance"
                value={`${data.attendanceSummary.present + data.attendanceSummary.late} days`}
                subtitle={`${data.attendanceSummary.totalHours}h logged this month`}
                icon="bi-clock-history"
                color="navy"
              />
            </div>
            <div className="col-sm-6 col-xl-3">
              <StatCard
                title="Training Enrollments"
                value={data.stats.registeredTrainings}
                subtitle={`${data.stats.upcomingTrainings} upcoming programs`}
                icon="bi-mortarboard-fill"
                color="info"
              />
            </div>
          </div>

          <div className="row g-3">
            {/* Quick Check-in / Check-out */}
            <div className="col-lg-5">
              <div className="ss-card p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <h6 className="fw-bold mb-1">Today's Attendance</h6>
                  <p className="text-muted small mb-3">
                    Mark your daily check-in and check-out directly from your dashboard.
                  </p>

                  {data.todayAttendance ? (
                    <div className="p-3 rounded-3 bg-light border mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="small text-muted">Status</span>
                        <StatusBadge status={data.todayAttendance.status} />
                      </div>
                      <div className="d-flex justify-content-between small mb-1">
                        <span className="text-muted">Check-In</span>
                        <span className="fw-semibold">
                          {data.todayAttendance.checkIn
                            ? new Date(data.todayAttendance.checkIn).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between small">
                        <span className="text-muted">Check-Out</span>
                        <span className="fw-semibold">
                          {data.todayAttendance.checkOut
                            ? new Date(data.todayAttendance.checkOut).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Not checked out'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-3 bg-light border mb-3 text-center small text-muted">
                      You have not checked in yet today.
                    </div>
                  )}
                </div>

                <div className="d-flex gap-2">
                  {!data.todayAttendance && (
                    <button
                      type="button"
                      className="btn btn-teal flex-fill"
                      disabled={clocking}
                      onClick={() => handleQuickAttendance('in')}
                    >
                      <i className="bi bi-box-arrow-in-right me-1" />
                      {clocking ? 'Recording...' : 'Check In Now'}
                    </button>
                  )}
                  {data.todayAttendance && !data.todayAttendance.checkOut && (
                    <button
                      type="button"
                      className="btn btn-navy flex-fill"
                      disabled={clocking}
                      onClick={() => handleQuickAttendance('out')}
                    >
                      <i className="bi bi-box-arrow-right me-1" />
                      {clocking ? 'Recording...' : 'Check Out Now'}
                    </button>
                  )}
                  {data.todayAttendance?.checkOut && (
                    <div className="w-100 text-center small fw-semibold text-success py-2 bg-success bg-opacity-10 rounded-3">
                      <i className="bi bi-check-circle-fill me-1" />
                      Completed today ({data.todayAttendance.workHours}h logged)
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="ss-card p-4 h-100">
                <h6 className="fw-bold mb-3">This Month's Attendance Breakdown</h6>
                <DonutChart
                  centerLabel="Days"
                  segments={[
                    { label: 'Present', value: data.attendanceSummary.present, color: '#0d9488' },
                    { label: 'Late', value: data.attendanceSummary.late, color: '#f59e0b' },
                    { label: 'Absent', value: data.attendanceSummary.absent, color: '#ef4444' },
                  ]}
                />
              </div>
            </div>
          </div>

          <AnnouncementsAndTrainingPanels
            announcements={data.recentAnnouncements}
            trainings={data.upcomingTrainingList}
            twoColumn
          />
        </>
      )}
    </div>
  );
};

const AnnouncementsAndTrainingPanels = ({ announcements = [], trainings = [], twoColumn = false }) => {
  return (
    <div className={twoColumn ? 'row g-3' : 'd-flex flex-column gap-3'}>
      <div className={twoColumn ? 'col-lg-6' : ''}>
        <div className="ss-card p-4 h-100">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Latest Announcements</h6>
            <Link to="/announcements" className="small text-decoration-none fw-semibold" style={{ color: '#0d9488' }}>
              View all →
            </Link>
          </div>
          {announcements.length === 0 ? (
            <p className="text-muted small mb-0">No announcements published yet.</p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {announcements.slice(0, 3).map((ann) => (
                <div key={ann._id} className="p-2.5 p-3 rounded-3 bg-light border">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    {ann.isImportant && <span className="badge bg-danger">Important</span>}
                    <span className="fw-semibold small text-dark">{ann.title}</span>
                  </div>
                  <p className="text-muted small mb-1 text-truncate">{ann.description}</p>
                  <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                    {new Date(ann.publishedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={twoColumn ? 'col-lg-6' : ''}>
        <div className="ss-card p-4 h-100">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="fw-bold mb-0">Upcoming Training Programs</h6>
            <Link to="/training" className="small text-decoration-none fw-semibold" style={{ color: '#0d9488' }}>
              Explore →
            </Link>
          </div>
          {trainings.length === 0 ? (
            <p className="text-muted small mb-0">No upcoming training sessions scheduled.</p>
          ) : (
            <div className="d-flex flex-column gap-2">
              {trainings.slice(0, 3).map((tr) => (
                <div
                  key={tr._id}
                  className="p-3 rounded-3 bg-light border d-flex align-items-center justify-content-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="fw-semibold small text-dark text-truncate">{tr.title}</div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                      {new Date(tr.trainingDate).toLocaleDateString()} • {tr.duration} • {tr.category}
                    </div>
                  </div>
                  <StatusBadge status={tr.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
