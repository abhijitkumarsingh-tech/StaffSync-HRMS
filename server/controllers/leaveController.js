const LeaveRequest = require('../models/LeaveRequest');
const Employee = require('../models/Employee');
const { normalizeDateOnly, calculateLeaveDays } = require('../utils/dateHelpers');

const LEAVE_TYPE_TO_BALANCE_KEY = {
  'Casual Leave': 'casual',
  'Sick Leave': 'sick',
  'Annual Leave': 'annual',
  'Emergency Leave': 'emergency',
};

const LEAVE_POPULATE = [
  {
    path: 'employee',
    select: 'firstName lastName employeeId email designation leaveBalance',
  },
  { path: 'department', select: 'name code' },
  { path: 'manager', select: 'firstName lastName employeeId email' },
  { path: 'reviewedBy', select: 'email role' },
];

/**
 * Apply for leave with date validation, overlap prevention, and balance checking.
 * POST /api/leaves
 */
const applyLeave = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(400).json({
        success: false,
        message: 'Employee profile is required to apply for leave.',
      });
    }

    const { leaveType, startDate, endDate, reason } = req.body;

    if (!leaveType || !startDate || !endDate || !reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Leave type, start date, end date, and reason are required.',
      });
    }

    const balanceKey = LEAVE_TYPE_TO_BALANCE_KEY[leaveType];
    if (!balanceKey) {
      return res.status(400).json({
        success: false,
        message: 'Invalid leave type selected.',
      });
    }

    const parsedStart = normalizeDateOnly(startDate);
    const parsedEnd = normalizeDateOnly(endDate);

    if (!parsedStart || !parsedEnd) {
      return res.status(400).json({
        success: false,
        message: 'Invalid start date or end date format.',
      });
    }

    if (parsedEnd < parsedStart) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date.',
      });
    }

    const totalDays = calculateLeaveDays(parsedStart, parsedEnd);
    const availableBalance = req.employee.leaveBalance?.[balanceKey] ?? 0;
    if (totalDays > availableBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient ${leaveType} balance. Requested ${totalDays} day(s), available ${availableBalance} day(s).`,
      });
    }

    // Prevent overlapping Pending or Approved leave requests
    const overlapping = await LeaveRequest.findOne({
      employee: req.employee._id,
      status: { $in: ['Pending', 'Approved'] },
      startDate: { $lte: parsedEnd },
      endDate: { $gte: parsedStart },
    });

    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: 'You already have a Pending or Approved leave request overlapping with these dates.',
      });
    }

    const leave = await LeaveRequest.create({
      employee: req.employee._id,
      department: req.employee.department?._id || req.employee.department || null,
      manager: req.employee.manager?._id || req.employee.manager || null,
      leaveType,
      startDate: parsedStart,
      endDate: parsedEnd,
      totalDays,
      reason: reason.trim(),
      status: 'Pending',
    });

    const populated = await LeaveRequest.findById(leave._id).populate(LEAVE_POPULATE);

    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Fetch leave requests based on user role and optional filters.
 * GET /api/leaves
 */
const getLeaves = async (req, res, next) => {
  try {
    const { status = '', leaveType = '', scope = '' } = req.query;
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
      const teamMembers = await Employee.find({ manager: req.employee._id }).select('_id');
      const teamIds = teamMembers.map((m) => m._id);
      filter.$or = [{ manager: req.employee._id }, { employee: { $in: teamIds } }];
    }

    if (status) filter.status = status;
    if (leaveType) filter.leaveType = leaveType;

    const leaves = await LeaveRequest.find(filter)
      .populate(LEAVE_POPULATE)
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: leaves.length,
      data: leaves,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve or reject a pending leave request (HR or assigned Manager).
 * PATCH /api/leaves/:id/review
 */
const reviewLeave = async (req, res, next) => {
  try {
    const { status, reviewComment = '' } = req.body;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Review decision must be Approved or Rejected.',
      });
    }

    if (status === 'Rejected' && !reviewComment.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a reason or comment when rejecting a leave request.',
      });
    }

    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found.',
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `This leave request has already been ${leave.status.toLowerCase()}.`,
      });
    }

    if (req.user.role === 'manager') {
      if (!req.employee) {
        return res.status(403).json({
          success: false,
          message: 'Manager profile not found.',
        });
      }
      if (String(leave.employee) === String(req.employee._id)) {
        return res.status(403).json({
          success: false,
          message: 'Managers cannot approve or reject their own leave request.',
        });
      }

      const targetEmp = await Employee.findById(leave.employee).select('manager');
      const isTeamMember =
        (leave.manager && String(leave.manager) === String(req.employee._id)) ||
        (targetEmp?.manager && String(targetEmp.manager) === String(req.employee._id));

      if (!isTeamMember) {
        return res.status(403).json({
          success: false,
          message: 'You can only review leave requests from your assigned team members.',
        });
      }
    }

    if (status === 'Approved') {
      const emp = await Employee.findById(leave.employee);
      if (!emp) {
        return res.status(404).json({
          success: false,
          message: 'Employee associated with this leave request no longer exists.',
        });
      }

      const balanceKey = LEAVE_TYPE_TO_BALANCE_KEY[leave.leaveType];
      const currentBalance = emp.leaveBalance?.[balanceKey] ?? 0;
      if (currentBalance < leave.totalDays) {
        return res.status(400).json({
          success: false,
          message: `Cannot approve: employee only has ${currentBalance} day(s) of ${leave.leaveType} remaining.`,
        });
      }

      emp.leaveBalance[balanceKey] = currentBalance - leave.totalDays;
      await emp.save();
    }

    leave.status = status;
    leave.reviewComment = reviewComment.trim();
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    await leave.save();

    const populated = await LeaveRequest.findById(leave._id).populate(LEAVE_POPULATE);

    res.json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel/withdraw a Pending leave request by its owner.
 * DELETE /api/leaves/:id
 */
const cancelLeave = async (req, res, next) => {
  try {
    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found.',
      });
    }

    const isOwner = req.employee && String(leave.employee) === String(req.employee._id);
    if (!isOwner && req.user.role !== 'hr') {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own leave requests.',
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending leave requests can be cancelled.',
      });
    }

    await leave.deleteOne();

    res.json({
      success: true,
      message: 'Leave request cancelled successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyLeave,
  getLeaves,
  reviewLeave,
  cancelLeave,
};
