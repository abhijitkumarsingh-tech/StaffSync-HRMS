const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');
const generateToken = require('../utils/generateToken');
const generateEmployeeId = require('../utils/employeeIdGenerator');
const emailService = require('../utils/emailService');

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

const hashResetToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

const resolvePrimaryClientUrl = () => {
  return (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
};

/**
 * Check if initial workspace setup is needed (no users exist yet).
 * GET /api/auth/setup-status
 */
const getSetupStatus = async (req, res, next) => {
  try {
    const userCount = await User.countDocuments();
    res.json({
      success: true,
      data: {
        hasUsers: userCount > 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Register a new user account.
 * If no users exist yet, bootstraps the initial HR Administrator account.
 * Otherwise, only an authenticated HR user can register accounts via this endpoint.
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const existingCount = await User.countDocuments();

    let requestedRole = req.body.role || 'employee';
    if (existingCount > 0) {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(403).json({
          success: false,
          message: 'Public registration is disabled. Please contact HR to create an account.',
        });
      }

      const token = authHeader.split(' ')[1];
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired token.',
        });
      }

      const actor = await User.findById(decoded.id);
      if (!actor || actor.role !== 'hr' || !actor.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Only HR Administrators can register new user accounts.',
        });
      }

      if (!['hr', 'manager', 'employee'].includes(requestedRole)) {
        return res.status(400).json({
          success: false,
          message: 'Role must be hr, manager, or employee.',
        });
      }
    } else {
      requestedRole = 'hr';
    }

    const { firstName, lastName, email, password, phone, designation, address } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'First name, last name, email, and password are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const duplicateUser = await User.findOne({ email: normalizedEmail });
    if (duplicateUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const employeeId = await generateEmployeeId();
    const user = await User.create({
      email: normalizedEmail,
      password,
      role: requestedRole,
      isActive: true,
    });

    let employee;
    try {
      employee = await Employee.create({
        employeeId,
        user: user._id,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail,
        phone: (phone || '000-000-0000').trim(),
        address: (address || '').trim(),
        designation: (designation || (requestedRole === 'hr' ? 'HR Administrator' : 'Team Member')).trim(),
        employmentStatus: 'Active',
      });

      user.employee = employee._id;
      await user.save();
    } catch (empErr) {
      await User.findByIdAndDelete(user._id);
      throw empErr;
    }

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: {
        token,
        user: {
          id: user._id,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
        },
        employee,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Authenticate user and issue JWT.
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact HR.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const employee = await Employee.findOne({ user: user._id })
      .populate('department', 'name code')
      .populate('manager', 'firstName lastName employeeId email designation');

    if (employee && ['Inactive', 'Terminated'].includes(employee.employmentStatus)) {
      return res.status(403).json({
        success: false,
        message: 'Your employment record is inactive. Please contact HR.',
      });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user);

    res.json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        token,
        user: {
          id: user._id,
          email: user.email,
          role: user.role,
          isActive: user.isActive,
          lastLogin: user.lastLogin,
        },
        employee,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Return currently authenticated user and linked employee profile.
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  res.json({
    success: true,
    data: {
      user: {
        id: req.user._id,
        email: req.user.email,
        role: req.user.role,
        isActive: req.user.isActive,
        lastLogin: req.user.lastLogin,
      },
      employee: req.employee,
    },
  });
};

/**
 * Change authenticated user's password.
 * PUT /api/auth/change-password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Request a password reset email with a single-use expiring token.
 * Always returns a uniform response to avoid email enumeration.
 * POST /api/auth/forgot-password
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (typeof email !== 'string' || !email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (!process.env.RESEND_API_KEY) {
      return res.status(503).json({
        success: false,
        message: 'Password reset email service is not configured.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail, isActive: true });

    const genericMessage =
      'If an active account with that email exists, a password reset link has been sent.';

    if (!user) {
      return res.json({
        success: true,
        message: genericMessage,
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashResetToken(rawToken);
    user.resetPasswordExpire = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save();

    const resetUrl = `${resolvePrimaryClientUrl()}/reset-password/${rawToken}`;

    try {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        resetUrl,
      });
    } catch (emailErr) {
      user.resetPasswordToken = null;
      user.resetPasswordExpire = null;
      await user.save();
      throw emailErr;
    }

    return res.json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset password using a valid, unexpired, single-use reset token.
 * POST /api/auth/reset-password/:token
 */
const resetPassword = async (req, res, next) => {
  try {
    const rawToken = req.params.token || req.body.token;
    const { password } = req.body;

    if (typeof rawToken !== 'string' || !rawToken.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required.',
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    const hashedToken = hashResetToken(rawToken.trim());
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: new Date() },
      isActive: true,
    }).select('+password +resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();

    return res.json({
      success: true,
      message: 'Password has been reset successfully. You may now sign in.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Stateless logout acknowledgement.
 * POST /api/auth/logout
 */
const logout = async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
};

module.exports = {
  getSetupStatus,
  register,
  login,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
  logout,
};
