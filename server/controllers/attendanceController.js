const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const {
  toDateKey,
  normalizeDateOnly,
  determineCheckInStatus,
  calculateWorkHours,
} = require('../utils/dateHelpers');

const ATTENDANCE_POPULATE = {
  path: 'employee',
  select: 'firstName lastName employeeId email designation department',
  populate: { path: 'department', select: 'name code' },
};

/**
 * Mark daily check-in for the authenticated employee.
 * Prevents duplicate check-in for the same day.
 * POST /api/attendance/check-in
 */
const checkIn = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(400).json({
        success: false,
        message: 'Employee profile is required to mark attendance.',
      });
    }

    const now = new Date();
    const dateKey = toDateKey(now);

    const existing = await Attendance.findOne({
      employee: req.employee._id,
      dateKey,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Attendance has already been marked for today (${dateKey}) with status ${existing.status}.`,
      });
    }

    const status = determineCheckInStatus(now);

    const record = await Attendance.create({
      employee: req.employee._id,
      dateKey,
      date: normalizeDateOnly(dateKey),
      checkIn: now,
      status,
      notes: (req.body.notes || '').trim(),
      markedBy: req.user._id,
    });

    const populated = await Attendance.findById(record._id).populate(ATTENDANCE_POPULATE);

    res.status(201).json({
      success: true,
      message: `Checked in at ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${status}).`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark daily check-out for the authenticated employee.
 * POST /api/attendance/check-out
 */
const checkOut = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(400).json({
        success: false,
        message: 'Employee profile is required to mark check-out.',
      });
    }

    const now = new Date();
    const dateKey = toDateKey(now);

    const record = await Attendance.findOne({
      employee: req.employee._id,
      dateKey,
    });

    if (!record || !record.checkIn) {
      return res.status(400).json({
        success: false,
        message: 'You must check in before checking out.',
      });
    }

    if (record.checkOut) {
      return res.status(409).json({
        success: false,
        message: 'You have already checked out for today.',
      });
    }

    record.checkOut = now;
    record.workHours = calculateWorkHours(record.checkIn, now);
    if (req.body.notes) {
      record.notes = req.body.notes.trim();
    }
    await record.save();

    const populated = await Attendance.findById(record._id).populate(ATTENDANCE_POPULATE);

    res.json({
      success: true,
      message: `Checked out successfully. Total hours: ${record.workHours}h.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get today's attendance record for the logged-in employee.
 * GET /api/attendance/today
 */
const getTodayAttendance = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.json({ success: true, data: null });
    }

    const dateKey = toDateKey(new Date());
    const record = await Attendance.findOne({
      employee: req.employee._id,
      dateKey,
    }).populate(ATTENDANCE_POPULATE);

    res.json({
      success: true,
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get attendance records scoped by role with date, month, status, and employee filters.
 * GET /api/attendance
 */
const getAttendanceRecords = async (req, res, next) => {
  try {
    const { dateKey = '', month = '', status = '', employeeId = '', scope = '' } = req.query;
    const filter = {};

    if (req.user.role === 'employee' || scope === 'mine') {
      if (!req.employee) {
        return res.json({ success: true, data: [] });
      }
      filter.employee = req.employee._id;
    } else if (req.user.role === 'manager') {
      if (!req.employee) {
        return res.json({ success: true, data: [] });
      }
      const team = await Employee.find({ manager: req.employee._id }).select('_id');
      const teamIds = team.map((t) => t._id);
      if (employeeId) {
        const allowed = teamIds.some((id) => String(id) === String(employeeId));
        if (!allowed && String(employeeId) !== String(req.employee._id)) {
          return res.status(403).json({
            success: false,
            message: 'You can only view attendance for your assigned team members.',
          });
        }
        filter.employee = employeeId;
      } else {
        filter.employee = { $in: teamIds };
      }
    } else if (req.user.role === 'hr' && employeeId) {
      filter.employee = employeeId;
    }

    if (dateKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        return res.status(400).json({
          success: false,
          message: 'Date filter must be in YYYY-MM-DD format.',
        });
      }
      filter.dateKey = dateKey;
    } else if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return res.status(400).json({
          success: false,
          message: 'Month filter must be in YYYY-MM format.',
        });
      }
      filter.dateKey = new RegExp(`^${month}`);
    }

    if (status) {
      filter.status = status;
    }

    const records = await Attendance.find(filter)
      .populate(ATTENDANCE_POPULATE)
      .sort({ dateKey: -1, createdAt: -1 });

    res.json({
      success: true,
      count: records.length,
      data: records,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Manually record or update attendance for an employee (HR only).
 * Prevents duplicate entries for the same employee & day.
 * POST /api/attendance/manual
 */
const markManualAttendance = async (req, res, next) => {
  try {
    const { employeeId, dateKey, status, notes = '' } = req.body;

    if (!employeeId || !dateKey || !status) {
      return res.status(400).json({
        success: false,
        message: 'Employee, date, and attendance status are required.',
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({
        success: false,
        message: 'Date must be in YYYY-MM-DD format.',
      });
    }

    if (!['Present', 'Absent', 'Late'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Present, Absent, or Late.',
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    const existing = await Attendance.findOne({ employee: employee._id, dateKey });
    if (existing) {
      existing.status = status;
      existing.notes = notes.trim();
      existing.markedBy = req.user._id;
      if (status === 'Absent') {
        existing.checkIn = null;
        existing.checkOut = null;
        existing.workHours = 0;
      }
      await existing.save();

      const updated = await Attendance.findById(existing._id).populate(ATTENDANCE_POPULATE);
      return res.json({
        success: true,
        message: `Attendance updated for ${employee.firstName} ${employee.lastName} on ${dateKey}.`,
        data: updated,
      });
    }

    const record = await Attendance.create({
      employee: employee._id,
      dateKey,
      date: normalizeDateOnly(dateKey),
      checkIn: status === 'Absent' ? null : new Date(`${dateKey}T09:00:00`),
      status,
      notes: notes.trim(),
      markedBy: req.user._id,
    });

    const populated = await Attendance.findById(record._id).populate(ATTENDANCE_POPULATE);

    res.status(201).json({
      success: true,
      message: `Attendance recorded for ${employee.firstName} ${employee.lastName} on ${dateKey}.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Generate aggregated attendance summary report by employee for HR and Managers.
 * GET /api/attendance/report
 */
const getAttendanceReport = async (req, res, next) => {
  try {
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const month = req.query.month || defaultMonth;

    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: 'Month parameter must be in YYYY-MM format.',
      });
    }

    const empFilter = { employmentStatus: { $in: ['Active', 'On Leave'] } };
    if (req.user.role === 'manager') {
      if (!req.employee) {
        return res.json({ success: true, data: { month, summary: [], totals: {} } });
      }
      empFilter.manager = req.employee._id;
    }

    const employees = await Employee.find(empFilter)
      .populate('department', 'name code')
      .select('firstName lastName employeeId department designation')
      .sort({ firstName: 1 })
      .lean();

    const empIds = employees.map((e) => e._id);
    const records = await Attendance.find({
      employee: { $in: empIds },
      dateKey: new RegExp(`^${month}`),
    }).lean();

    const byEmployee = new Map();
    for (const emp of employees) {
      byEmployee.set(String(emp._id), {
        employeeId: emp.employeeId,
        _id: emp._id,
        name: `${emp.firstName} ${emp.lastName}`,
        designation: emp.designation,
        department: emp.department?.name || 'Unassigned',
        present: 0,
        late: 0,
        absent: 0,
        totalMarked: 0,
        totalHours: 0,
      });
    }

    let totalPresent = 0;
    let totalLate = 0;
    let totalAbsent = 0;

    for (const rec of records) {
      const entry = byEmployee.get(String(rec.employee));
      if (!entry) continue;
      entry.totalMarked += 1;
      entry.totalHours = Number((entry.totalHours + (rec.workHours || 0)).toFixed(2));
      if (rec.status === 'Present') {
        entry.present += 1;
        totalPresent += 1;
      } else if (rec.status === 'Late') {
        entry.late += 1;
        totalLate += 1;
      } else if (rec.status === 'Absent') {
        entry.absent += 1;
        totalAbsent += 1;
      }
    }

    const summary = Array.from(byEmployee.values()).map((item) => ({
      ...item,
      attendanceRate:
        item.totalMarked > 0
          ? Math.round(((item.present + item.late) / item.totalMarked) * 100)
          : 0,
    }));

    res.json({
      success: true,
      data: {
        month,
        totals: {
          employees: employees.length,
          present: totalPresent,
          late: totalLate,
          absent: totalAbsent,
          totalRecords: records.length,
        },
        summary,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkIn,
  checkOut,
  getTodayAttendance,
  getAttendanceRecords,
  markManualAttendance,
  getAttendanceReport,
};
