const Employee = require('../models/Employee');
const User = require('../models/User');
const Department = require('../models/Department');
const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const TrainingRegistration = require('../models/TrainingRegistration');
const generateEmployeeId = require('../utils/employeeIdGenerator');
const { escapeRegex } = require('../utils/regexHelper');

const LEAVE_FIELD_POPULATE = [
  { path: 'department', select: 'name code' },
  { path: 'manager', select: 'firstName lastName employeeId email designation' },
  { path: 'user', select: 'email role isActive lastLogin' },
];

/**
 * List employees based on role scope, with search, filter, and sorting.
 * GET /api/employees
 */
const getEmployees = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      status = '',
      role = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const filter = {};

    if (req.user.role === 'manager') {
      if (!req.employee) {
        return res.json({ success: true, data: [] });
      }
      filter.manager = req.employee._id;
    }

    if (department) {
      filter.department = department;
    }

    if (status) {
      filter.employmentStatus = status;
    }

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { firstName: regex },
        { lastName: regex },
        { employeeId: regex },
        { email: regex },
        { designation: regex },
      ];
    }

    const sortDir = sortOrder === 'asc' ? 1 : -1;
    let sortSpec = { createdAt: sortDir };
    if (sortBy === 'name') {
      sortSpec = { firstName: sortDir, lastName: sortDir };
    } else if (sortBy === 'employeeId') {
      sortSpec = { employeeId: sortDir };
    } else if (sortBy === 'joiningDate') {
      sortSpec = { joiningDate: sortDir };
    }

    let employees = await Employee.find(filter)
      .populate(LEAVE_FIELD_POPULATE)
      .sort(sortSpec);

    if (role) {
      employees = employees.filter((emp) => emp.user && emp.user.role === role);
    }

    res.json({
      success: true,
      count: employees.length,
      data: employees,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Return list of eligible managers (users with manager or hr role) for assignment dropdowns.
 * GET /api/employees/managers
 */
const getManagersList = async (req, res, next) => {
  try {
    const managerUsers = await User.find({
      role: { $in: ['manager', 'hr'] },
      isActive: true,
    }).select('_id role');

    const userIds = managerUsers.map((u) => u._id);
    const managers = await Employee.find({
      user: { $in: userIds },
      employmentStatus: 'Active',
    })
      .select('firstName lastName employeeId designation department email user')
      .populate('department', 'name code')
      .populate('user', 'role')
      .sort({ firstName: 1 });

    res.json({
      success: true,
      data: managers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get a single employee profile with RBAC check.
 * GET /api/employees/:id
 */
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id).populate(LEAVE_FIELD_POPULATE);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    const isSelf = req.employee && String(req.employee._id) === String(employee._id);
    const isAssignedManager =
      req.user.role === 'manager' &&
      req.employee &&
      employee.manager &&
      String(employee.manager._id) === String(req.employee._id);

    if (req.user.role !== 'hr' && !isSelf && !isAssignedManager) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this employee profile.',
      });
    }

    res.json({
      success: true,
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Shared helper to atomically provision a User and linked Employee record.
 */
const provisionUserAndEmployee = async ({
  firstName,
  lastName,
  email,
  password,
  phone = '',
  address = '',
  department = null,
  designation,
  manager = null,
  joiningDate,
  role,
  employmentStatus = 'Active',
  emergencyContact = {},
}) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  if (department) {
    const deptExists = await Department.findById(department);
    if (!deptExists) {
      const err = new Error('Selected department does not exist.');
      err.statusCode = 400;
      throw err;
    }
  }

  if (manager) {
    const mgrExists = await Employee.findById(manager);
    if (!mgrExists) {
      const err = new Error('Selected manager does not exist.');
      err.statusCode = 400;
      throw err;
    }
  }

  const employeeId = await generateEmployeeId();
  const user = await User.create({
    email: normalizedEmail,
    password,
    role,
    isActive: !['Inactive', 'Terminated'].includes(employmentStatus),
  });

  let employee;
  try {
    employee = await Employee.create({
      employeeId,
      user: user._id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      phone: (phone || '').trim(),
      address: (address || '').trim(),
      department: department || null,
      designation: designation.trim(),
      manager: manager || null,
      joiningDate: joiningDate || new Date(),
      employmentStatus,
      emergencyContact: emergencyContact || {},
    });

    user.employee = employee._id;
    await user.save();
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }

  return Employee.findById(employee._id).populate(LEAVE_FIELD_POPULATE);
};

/**
 * Register a new employee and linked user account (HR only).
 * POST /api/employees
 */
const createEmployee = async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      address,
      department,
      designation,
      manager,
      joiningDate,
      role = 'employee',
      employmentStatus = 'Active',
      emergencyContact,
    } = req.body;

    if (!firstName || !lastName || !email || !password || !phone || !designation) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name, email, password, phone, and designation are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Initial password must be at least 6 characters long.',
      });
    }

    if (!['hr', 'manager', 'employee'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be hr, manager, or employee.',
      });
    }

    const populated = await provisionUserAndEmployee({
      firstName,
      lastName,
      email,
      password,
      phone,
      address,
      department,
      designation,
      manager,
      joiningDate,
      role,
      employmentStatus,
      emergencyContact,
    });

    res.status(201).json({
      success: true,
      message: `Employee ${populated.employeeId} created successfully.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new Manager account with role strictly assigned to "manager" (HR only).
 * POST /api/employees/managers
 */
const createManager = async (req, res, next) => {
  try {
    const {
      name,
      firstName,
      lastName,
      email,
      password,
      designation,
      department,
      employmentStatus = 'Active',
      phone = '',
    } = req.body;

    let resolvedFirstName = (firstName || '').trim();
    let resolvedLastName = (lastName || '').trim();

    if ((!resolvedFirstName || !resolvedLastName) && name && name.trim()) {
      const parts = name.trim().split(/\s+/);
      resolvedFirstName = resolvedFirstName || parts[0];
      resolvedLastName = resolvedLastName || (parts.slice(1).join(' ') || '-');
    }

    if (!resolvedFirstName || !resolvedLastName || !email || !password || !designation) {
      return res.status(400).json({
        success: false,
        message: 'Name, work email, password, and designation are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const validStatuses = ['Active', 'Inactive', 'On Leave', 'Terminated'];
    if (!validStatuses.includes(employmentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employment status.',
      });
    }

    // Automatically and unconditionally assign the "manager" role
    const populated = await provisionUserAndEmployee({
      firstName: resolvedFirstName,
      lastName: resolvedLastName,
      email,
      password,
      phone,
      department,
      designation,
      role: 'manager',
      employmentStatus,
    });

    res.status(201).json({
      success: true,
      message: `Manager ${populated.firstName} ${populated.lastName} (${populated.employeeId}) created successfully.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update employee details, department, manager, status, and user role (HR only).
 * PUT /api/employees/:id
 */
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    const {
      firstName,
      lastName,
      email,
      phone,
      address,
      department,
      designation,
      manager,
      joiningDate,
      employmentStatus,
      role,
      emergencyContact,
      leaveBalance,
    } = req.body;

    if (manager && String(manager) === String(employee._id)) {
      return res.status(400).json({
        success: false,
        message: 'An employee cannot be assigned as their own manager.',
      });
    }

    if (firstName !== undefined) employee.firstName = firstName.trim();
    if (lastName !== undefined) employee.lastName = lastName.trim();
    if (phone !== undefined) employee.phone = phone.trim();
    if (address !== undefined) employee.address = address.trim();
    if (department !== undefined) employee.department = department || null;
    if (designation !== undefined) employee.designation = designation.trim();
    if (manager !== undefined) employee.manager = manager || null;
    if (joiningDate !== undefined) employee.joiningDate = joiningDate;
    if (employmentStatus !== undefined) employee.employmentStatus = employmentStatus;
    if (emergencyContact !== undefined) employee.emergencyContact = emergencyContact;
    if (leaveBalance !== undefined) employee.leaveBalance = leaveBalance;

    if (email !== undefined && email.trim().toLowerCase() !== employee.email) {
      const normalizedEmail = email.trim().toLowerCase();
      const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: employee.user } });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Another account already uses this email.',
        });
      }
      employee.email = normalizedEmail;
    }

    await employee.save();

    if (employee.user) {
      const user = await User.findById(employee.user);
      if (user) {
        if (email !== undefined) user.email = employee.email;
        if (role && ['hr', 'manager', 'employee'].includes(role)) {
          user.role = role;
        }
        if (employmentStatus !== undefined) {
          user.isActive = !['Inactive', 'Terminated'].includes(employmentStatus);
        }
        await user.save();
      }
    }

    const updated = await Employee.findById(employee._id).populate(LEAVE_FIELD_POPULATE);

    res.json({
      success: true,
      message: 'Employee updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Allow logged-in employee to update permitted personal fields only.
 * PUT /api/employees/me/profile
 */
const updateMyProfile = async (req, res, next) => {
  try {
    if (!req.employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee profile not found for this user.',
      });
    }

    const { phone, address, emergencyContact } = req.body;
    const employee = await Employee.findById(req.employee._id);

    if (phone !== undefined) {
      if (!phone.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Phone number cannot be empty.',
        });
      }
      employee.phone = phone.trim();
    }

    if (address !== undefined) {
      employee.address = address.trim();
    }

    if (emergencyContact !== undefined) {
      employee.emergencyContact = {
        name: (emergencyContact.name || '').trim(),
        relationship: (emergencyContact.relationship || '').trim(),
        phone: (emergencyContact.phone || '').trim(),
      };
    }

    await employee.save();

    const updated = await Employee.findById(employee._id).populate(LEAVE_FIELD_POPULATE);

    res.json({
      success: true,
      message: 'Personal profile updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Deactivate or permanently delete an employee account (HR only).
 * DELETE /api/employees/:id
 */
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.',
      });
    }

    if (req.employee && String(req.employee._id) === String(employee._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete or deactivate your own account while signed in.',
      });
    }

    const permanent = req.query.permanent === 'true';

    if (permanent) {
      if (employee.user) {
        await User.findByIdAndDelete(employee.user);
      }
      await Promise.all([
        Employee.updateMany({ manager: employee._id }, { $set: { manager: null } }),
        Department.updateMany({ head: employee._id }, { $set: { head: null } }),
        LeaveRequest.deleteMany({ employee: employee._id }),
        Attendance.deleteMany({ employee: employee._id }),
        TrainingRegistration.deleteMany({ employee: employee._id }),
      ]);
      await employee.deleteOne();

      return res.json({
        success: true,
        message: 'Employee record deleted permanently.',
      });
    }

    // Soft deactivation
    employee.employmentStatus = 'Inactive';
    await employee.save();
    if (employee.user) {
      await User.findByIdAndUpdate(employee.user, { isActive: false });
    }

    res.json({
      success: true,
      message: 'Employee account deactivated successfully.',
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEmployees,
  getManagersList,
  getEmployeeById,
  createEmployee,
  createManager,
  updateEmployee,
  updateMyProfile,
  deleteEmployee,
};
