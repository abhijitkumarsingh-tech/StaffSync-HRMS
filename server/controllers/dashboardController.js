const Employee = require('../models/Employee');
const Department = require('../models/Department');
const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Training = require('../models/Training');
const TrainingRegistration = require('../models/TrainingRegistration');
const { toDateKey } = require('../utils/dateHelpers');

/**
 * Fetch recent announcements and upcoming/ongoing trainings shared across all dashboards.
 */
const getSharedDashboardLists = async () => {
  const [recentAnnouncements, upcomingTrainingDocs] = await Promise.all([
    Announcement.find({ isActive: true })
      .sort({ isImportant: -1, publishedAt: -1 })
      .limit(5)
      .lean(),
    Training.find({ status: { $in: ['Upcoming', 'Ongoing'] } })
      .sort({ trainingDate: 1 })
      .limit(4)
      .lean(),
  ]);

  const regCounts = await TrainingRegistration.aggregate([
    {
      $match: {
        training: { $in: upcomingTrainingDocs.map((t) => t._id) },
        participationStatus: { $ne: 'Cancelled' },
      },
    },
    { $group: { _id: '$training', count: { $sum: 1 } } },
  ]);
  const regCountMap = new Map(regCounts.map((r) => [String(r._id), r.count]));

  const upcomingTrainingList = upcomingTrainingDocs.map((t) => ({
    ...t,
    registeredCount: regCountMap.get(String(t._id)) || 0,
  }));

  return { recentAnnouncements, upcomingTrainingList };
};

/**
 * HR Dashboard analytics from MongoDB.
 * GET /api/dashboard/hr
 */
const getHRDashboard = async (req, res, next) => {
  try {
    const todayKey = toDateKey(new Date());
    const { recentAnnouncements, upcomingTrainingList } = await getSharedDashboardLists();

    const [
      totalEmployees,
      activeEmployees,
      totalDepartments,
      pendingLeaveRequests,
      todayRecords,
      recentPendingLeaves,
      departments,
      totalTrainings,
      upcomingTrainingsCount,
      totalRegistrations,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ employmentStatus: 'Active' }),
      Department.countDocuments({ isActive: true }),
      LeaveRequest.countDocuments({ status: 'Pending' }),
      Attendance.find({ dateKey: todayKey }).lean(),
      LeaveRequest.find({ status: 'Pending' })
        .populate('employee', 'firstName lastName employeeId designation')
        .populate('department', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Department.find({ isActive: true }).select('name code').lean(),
      Training.countDocuments(),
      Training.countDocuments({ status: { $in: ['Upcoming', 'Ongoing'] } }),
      TrainingRegistration.countDocuments({ participationStatus: { $ne: 'Cancelled' } }),
    ]);

    const presentToday = todayRecords.filter((r) =>
      ['Present', 'Late'].includes(r.status)
    ).length;
    const lateToday = todayRecords.filter((r) => r.status === 'Late').length;
    const explicitAbsentToday = todayRecords.filter((r) => r.status === 'Absent').length;
    const absentToday = Math.max(explicitAbsentToday, activeEmployees - presentToday);

    const deptCounts = await Employee.aggregate([
      { $match: { department: { $ne: null }, employmentStatus: 'Active' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]);
    const deptMap = new Map(deptCounts.map((d) => [String(d._id), d.count]));
    const departmentDistribution = departments.map((d) => ({
      _id: d._id,
      name: d.name,
      code: d.code,
      count: deptMap.get(String(d._id)) || 0,
    }));

    const dateKeys = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dateKeys.push({
        dateKey: toDateKey(d),
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      });
    }

    const weekRecords = await Attendance.find({
      dateKey: { $in: dateKeys.map((dk) => dk.dateKey) },
    }).lean();

    const attendanceTrend = dateKeys.map(({ dateKey, label }) => {
      const dayRecs = weekRecords.filter((r) => r.dateKey === dateKey);
      return {
        dateKey,
        label,
        present: dayRecs.filter((r) => r.status === 'Present').length,
        late: dayRecs.filter((r) => r.status === 'Late').length,
        absent: dayRecs.filter((r) => r.status === 'Absent').length,
      };
    });

    return res.json({
      success: true,
      data: {
        role: 'hr',
        stats: {
          totalEmployees,
          activeEmployees,
          presentToday,
          lateToday,
          absentToday,
          pendingLeaveRequests,
          totalDepartments,
          totalTrainings,
          upcomingTrainings: upcomingTrainingsCount,
          totalRegistrations,
        },
        departmentDistribution,
        attendanceTrend,
        recentPendingLeaves,
        recentAnnouncements,
        upcomingTrainingList,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Manager Dashboard analytics from MongoDB.
 * GET /api/dashboard/manager
 */
const getManagerDashboard = async (req, res, next) => {
  try {
    const todayKey = toDateKey(new Date());
    const { recentAnnouncements, upcomingTrainingList } = await getSharedDashboardLists();

    const teamMembers = req.employee
      ? await Employee.find({ manager: req.employee._id })
          .populate('department', 'name code')
          .select('firstName lastName employeeId designation employmentStatus department')
          .lean()
      : [];

    const teamIds = teamMembers.map((m) => m._id);

    const [
      todayTeamAttendance,
      pendingLeaveRequests,
      pendingTeamLeaves,
      upcomingTrainingsCount,
      teamTrainingRegistrations,
    ] = await Promise.all([
      Attendance.find({ employee: { $in: teamIds }, dateKey: todayKey }).lean(),
      LeaveRequest.countDocuments({
        status: 'Pending',
        $or: [{ manager: req.employee?._id }, { employee: { $in: teamIds } }],
      }),
      LeaveRequest.find({
        status: 'Pending',
        $or: [{ manager: req.employee?._id }, { employee: { $in: teamIds } }],
      })
        .populate('employee', 'firstName lastName employeeId designation')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Training.countDocuments({ status: { $in: ['Upcoming', 'Ongoing'] } }),
      TrainingRegistration.countDocuments({
        employee: { $in: teamIds },
        participationStatus: { $ne: 'Cancelled' },
      }),
    ]);

    const present = todayTeamAttendance.filter((a) => a.status === 'Present').length;
    const late = todayTeamAttendance.filter((a) => a.status === 'Late').length;
    const explicitAbsent = todayTeamAttendance.filter((a) => a.status === 'Absent').length;
    const notMarked = Math.max(0, teamMembers.length - (present + late + explicitAbsent));

    return res.json({
      success: true,
      data: {
        role: 'manager',
        stats: {
          totalTeamMembers: teamMembers.length,
          teamPresentToday: present + late,
          teamAbsentToday: explicitAbsent + notMarked,
          pendingLeaveRequests,
          upcomingTrainings: upcomingTrainingsCount,
          teamTrainingRegistrations,
        },
        teamAttendanceBreakdown: {
          present,
          late,
          absent: explicitAbsent,
          notMarked,
        },
        teamMembers,
        pendingTeamLeaves,
        recentAnnouncements,
        upcomingTrainingList,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Employee Portal analytics from MongoDB.
 * GET /api/dashboard/employee
 */
const getEmployeeDashboard = async (req, res, next) => {
  try {
    const todayKey = toDateKey(new Date());
    const currentMonth = todayKey.slice(0, 7);
    const { recentAnnouncements, upcomingTrainingList } = await getSharedDashboardLists();

    const empId = req.employee?._id;
    const [
      todayAttendance,
      monthAttendance,
      pendingLeaveRequests,
      myLeaves,
      myTrainingRegs,
    ] = empId
      ? await Promise.all([
          Attendance.findOne({ employee: empId, dateKey: todayKey }).lean(),
          Attendance.find({ employee: empId, dateKey: new RegExp(`^${currentMonth}`) }).lean(),
          LeaveRequest.countDocuments({ employee: empId, status: 'Pending' }),
          LeaveRequest.find({ employee: empId }).sort({ createdAt: -1 }).limit(5).lean(),
          TrainingRegistration.find({
            employee: empId,
            participationStatus: { $ne: 'Cancelled' },
          })
            .populate('training')
            .lean(),
        ])
      : [null, [], 0, [], []];

    const attendanceSummary = {
      present: monthAttendance.filter((a) => a.status === 'Present').length,
      late: monthAttendance.filter((a) => a.status === 'Late').length,
      absent: monthAttendance.filter((a) => a.status === 'Absent').length,
      totalHours: Number(
        monthAttendance.reduce((sum, a) => sum + (a.workHours || 0), 0).toFixed(2)
      ),
    };

    const myRegTrainingIds = new Set(myTrainingRegs.map((r) => String(r.training?._id)));
    const enrichedUpcomingTrainings = upcomingTrainingList.map((t) => ({
      ...t,
      isRegistered: myRegTrainingIds.has(String(t._id)),
    }));

    return res.json({
      success: true,
      data: {
        role: 'employee',
        stats: {
          leaveBalance: req.employee?.leaveBalance || {
            casual: 0,
            sick: 0,
            annual: 0,
            emergency: 0,
          },
          pendingLeaveRequests,
          registeredTrainings: myTrainingRegs.length,
          upcomingTrainings: upcomingTrainingList.length,
        },
        todayAttendance,
        attendanceSummary,
        recentLeaves: myLeaves,
        recentAnnouncements,
        upcomingTrainingList: enrichedUpcomingTrainings,
        myTrainingRegistrations: myTrainingRegs,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Dispatch to role-specific dashboard based on authenticated user's role.
 * GET /api/dashboard
 */
const getDashboardStats = async (req, res, next) => {
  if (req.user.role === 'hr') {
    return getHRDashboard(req, res, next);
  }
  if (req.user.role === 'manager') {
    return getManagerDashboard(req, res, next);
  }
  return getEmployeeDashboard(req, res, next);
};

module.exports = {
  getDashboardStats,
  getHRDashboard,
  getManagerDashboard,
  getEmployeeDashboard,
};
