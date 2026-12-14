const crypto = require('crypto');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Training = require('../models/Training');
const TrainingRegistration = require('../models/TrainingRegistration');
const generateEmployeeId = require('./employeeIdGenerator');
const { toDateKey, normalizeDateOnly } = require('./dateHelpers');

dotenv.config();

const generateSecurePassword = () => {
  return `Ss!${crypto.randomBytes(9).toString('base64url')}9`;
};

const ensureDepartment = async ({ name, code, description }) => {
  const existing = await Department.findOne({ $or: [{ code }, { name }] });
  if (existing) {
    return existing;
  }
  return Department.create({ name, code, description });
};

/**
 * Safely ensure a staff account exists without overwriting existing accounts or data.
 */
const ensureStaffAccount = async ({
  firstName,
  lastName,
  email,
  password,
  role,
  phone,
  address,
  department,
  designation,
  manager = null,
  joiningDate,
}) => {
  const normalizedEmail = email.trim().toLowerCase();
  let user = await User.findOne({ email: normalizedEmail });
  let employee = await Employee.findOne({ email: normalizedEmail });
  let created = false;

  if (user && employee) {
    // Repair link if missing without modifying existing password or profile data
    let changed = false;
    if (!user.employee) {
      user.employee = employee._id;
      await user.save();
    }
    if (!employee.user) {
      employee.user = user._id;
      changed = true;
    }
    if (changed) {
      await employee.save();
    }
    return { user, employee, created: false };
  }

  if (!user) {
    user = await User.create({
      email: normalizedEmail,
      password,
      role,
      isActive: true,
    });
    created = true;
  }

  if (!employee) {
    const employeeId = await generateEmployeeId();
    employee = await Employee.create({
      employeeId,
      user: user._id,
      firstName,
      lastName,
      email: normalizedEmail,
      phone,
      address,
      department,
      designation,
      manager,
      joiningDate,
      employmentStatus: 'Active',
    });
  }

  if (!user.employee || String(user.employee) !== String(employee._id)) {
    user.employee = employee._id;
    await user.save();
  }
  if (!employee.user || String(employee.user) !== String(user._id)) {
    employee.user = user._id;
    await employee.save();
  }

  return { user, employee, created };
};

const runSeed = async () => {
  try {
    await connectDB();

    console.log('Ensuring departments exist (non-destructive)...');
    const [hrDept, engDept, productDept, opsDept] = await Promise.all([
      ensureDepartment({
        name: 'Human Resources',
        code: 'HR',
        description: 'People operations, talent acquisition, compliance, and employee wellbeing.',
      }),
      ensureDepartment({
        name: 'Engineering',
        code: 'ENG',
        description: 'Core software engineering, platform architecture, and quality assurance.',
      }),
      ensureDepartment({
        name: 'Product & Design',
        code: 'PRD',
        description: 'Product strategy, UX/UI design systems, and customer research.',
      }),
      ensureDepartment({
        name: 'Operations & Finance',
        code: 'OPS',
        description: 'Business operations, payroll coordination, and vendor management.',
      }),
    ]);

    const hrPassword = process.env.SEED_HR_PASSWORD || generateSecurePassword();
    const managerPassword = process.env.SEED_MANAGER_PASSWORD || generateSecurePassword();
    const employeePassword = process.env.SEED_EMPLOYEE_PASSWORD || generateSecurePassword();

    console.log('Ensuring HR, Manager, and Employee demo accounts exist...');
    const hrAdmin = await ensureStaffAccount({
      firstName: 'Ananya',
      lastName: 'Sharma',
      email: 'hr@staffsync.com',
      password: hrPassword,
      role: 'hr',
      phone: '+91 98765 43210',
      address: '42 Corporate Park, Bengaluru',
      department: hrDept._id,
      designation: 'Head of People Operations',
      joiningDate: new Date('2022-03-15'),
    });

    const engManager = await ensureStaffAccount({
      firstName: 'Rohan',
      lastName: 'Verma',
      email: 'manager@staffsync.com',
      password: managerPassword,
      role: 'manager',
      phone: '+91 98765 43211',
      address: '18 Tech Enclave, Bengaluru',
      department: engDept._id,
      designation: 'Engineering Manager',
      manager: hrAdmin.employee._id,
      joiningDate: new Date('2022-07-01'),
    });

    const productManager = await ensureStaffAccount({
      firstName: 'Meera',
      lastName: 'Nair',
      email: 'meera.manager@staffsync.com',
      password: process.env.SEED_MANAGER_PASSWORD || generateSecurePassword(),
      role: 'manager',
      phone: '+91 98765 43212',
      address: '9 Innovation Hub, Pune',
      department: productDept._id,
      designation: 'Product Lead',
      manager: hrAdmin.employee._id,
      joiningDate: new Date('2023-01-10'),
    });

    if (!hrDept.head) {
      hrDept.head = hrAdmin.employee._id;
      await hrDept.save();
    }
    if (!engDept.head) {
      engDept.head = engManager.employee._id;
      await engDept.save();
    }
    if (!productDept.head) {
      productDept.head = productManager.employee._id;
      await productDept.save();
    }

    const emp1 = await ensureStaffAccount({
      firstName: 'Aarav',
      lastName: 'Patel',
      email: 'employee@staffsync.com',
      password: employeePassword,
      role: 'employee',
      phone: '+91 98765 43213',
      address: '215 Residency Road, Bengaluru',
      department: engDept._id,
      designation: 'Senior Full-Stack Developer',
      manager: engManager.employee._id,
      joiningDate: new Date('2023-06-12'),
    });

    const emp2 = await ensureStaffAccount({
      firstName: 'Priya',
      lastName: 'Kulkarni',
      email: 'priya.k@staffsync.com',
      password: process.env.SEED_EMPLOYEE_PASSWORD || generateSecurePassword(),
      role: 'employee',
      phone: '+91 98765 43214',
      address: '77 Baner Street, Pune',
      department: engDept._id,
      designation: 'Frontend Engineer',
      manager: engManager.employee._id,
      joiningDate: new Date('2024-02-05'),
    });

    const emp3 = await ensureStaffAccount({
      firstName: 'Vikram',
      lastName: 'Singh',
      email: 'vikram.s@staffsync.com',
      password: process.env.SEED_EMPLOYEE_PASSWORD || generateSecurePassword(),
      role: 'employee',
      phone: '+91 98765 43215',
      address: '14 Sector 62, Noida',
      department: productDept._id,
      designation: 'UI/UX Designer',
      manager: productManager.employee._id,
      joiningDate: new Date('2024-05-20'),
    });

    const emp4 = await ensureStaffAccount({
      firstName: 'Sneha',
      lastName: 'Reddy',
      email: 'sneha.r@staffsync.com',
      password: process.env.SEED_EMPLOYEE_PASSWORD || generateSecurePassword(),
      role: 'employee',
      phone: '+91 98765 43216',
      address: '89 Jubilee Hills, Hyderabad',
      department: opsDept._id,
      designation: 'Operations Specialist',
      manager: hrAdmin.employee._id,
      joiningDate: new Date('2024-08-01'),
    });

    const allStaff = [
      hrAdmin.employee,
      engManager.employee,
      productManager.employee,
      emp1.employee,
      emp2.employee,
      emp3.employee,
      emp4.employee,
    ];

    console.log('Ensuring sample attendance records exist for the past 5 days...');
    for (let dayOffset = 5; dayOffset >= 1; dayOffset -= 1) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - dayOffset);
      const dateKey = toDateKey(targetDate);

      for (let idx = 0; idx < allStaff.length; idx += 1) {
        const emp = allStaff[idx];
        const exists = await Attendance.findOne({ employee: emp._id, dateKey }).select('_id').lean();
        if (exists) continue;

        const isLate = (idx + dayOffset) % 5 === 0;
        const isAbsent = idx === 6 && dayOffset === 2;
        const checkIn = isAbsent
          ? null
          : new Date(`${dateKey}T${isLate ? '09:48:00' : '09:05:00'}`);
        const checkOut = isAbsent ? null : new Date(`${dateKey}T18:10:00`);

        await Attendance.create({
          employee: emp._id,
          dateKey,
          date: normalizeDateOnly(dateKey),
          checkIn,
          checkOut,
          workHours: isAbsent ? 0 : isLate ? 8.37 : 9.08,
          status: isAbsent ? 'Absent' : isLate ? 'Late' : 'Present',
          notes: isAbsent ? 'Scheduled day off' : '',
          markedBy: emp.user,
        });
      }
    }

    const existingLeavesCount = await LeaveRequest.countDocuments();
    if (existingLeavesCount === 0) {
      console.log('Creating initial sample leave requests...');
      const nextWeekStart = new Date();
      nextWeekStart.setDate(nextWeekStart.getDate() + 4);
      const nextWeekEnd = new Date(nextWeekStart);
      nextWeekEnd.setDate(nextWeekEnd.getDate() + 1);

      const nextMonthStart = new Date();
      nextMonthStart.setDate(nextMonthStart.getDate() + 14);
      const nextMonthEnd = new Date(nextMonthStart);
      nextMonthEnd.setDate(nextMonthEnd.getDate() + 2);

      const pastStart = new Date();
      pastStart.setDate(pastStart.getDate() - 10);
      const pastEnd = new Date(pastStart);
      pastEnd.setDate(pastEnd.getDate() + 1);

      await LeaveRequest.create([
        {
          employee: emp1.employee._id,
          department: engDept._id,
          manager: engManager.employee._id,
          leaveType: 'Casual Leave',
          startDate: normalizeDateOnly(nextWeekStart),
          endDate: normalizeDateOnly(nextWeekEnd),
          totalDays: 2,
          reason: 'Attending a family function out of town.',
          status: 'Pending',
        },
        {
          employee: emp2.employee._id,
          department: engDept._id,
          manager: engManager.employee._id,
          leaveType: 'Annual Leave',
          startDate: normalizeDateOnly(nextMonthStart),
          endDate: normalizeDateOnly(nextMonthEnd),
          totalDays: 3,
          reason: 'Planned annual vacation with family.',
          status: 'Pending',
        },
        {
          employee: emp3.employee._id,
          department: productDept._id,
          manager: productManager.employee._id,
          leaveType: 'Sick Leave',
          startDate: normalizeDateOnly(pastStart),
          endDate: normalizeDateOnly(pastEnd),
          totalDays: 2,
          reason: 'Seasonal fever and rest advised by doctor.',
          status: 'Approved',
          reviewedBy: productManager.user._id,
          reviewComment: 'Approved. Take care and rest well.',
          reviewedAt: new Date(),
        },
      ]);
    }

    const sampleAnnouncements = [
      {
        title: 'Q4 Performance Review & Goal Setting Cycle',
        description:
          'The Q4 performance check-in window opens next Monday. Please schedule 1-on-1 review sessions with your reporting manager and update your quarterly milestones.',
        category: 'Policy',
        isImportant: true,
        createdBy: hrAdmin.user._id,
      },
      {
        title: 'Updated Hybrid Work & Core Collaboration Hours',
        description:
          'Core collaboration hours are 10:00 AM to 4:00 PM across all engineering and product squads. Daily attendance check-in remains open via StaffSync.',
        category: 'General',
        isImportant: false,
        createdBy: hrAdmin.user._id,
      },
      {
        title: 'Annual Town Hall & Innovation Showcase',
        description:
          'Join leadership this Friday at 4:00 PM in the main auditorium or via livestream for product demos and recognition awards.',
        category: 'Event',
        isImportant: true,
        createdBy: hrAdmin.user._id,
      },
    ];

    for (const ann of sampleAnnouncements) {
      const exists = await Announcement.findOne({ title: ann.title }).select('_id').lean();
      if (!exists) {
        await Announcement.create(ann);
      }
    }

    const t1Date = new Date();
    t1Date.setDate(t1Date.getDate() + 5);
    const t2Date = new Date();
    t2Date.setDate(t2Date.getDate() + 12);
    const t3Date = new Date();
    t3Date.setDate(t3Date.getDate() - 7);

    const ensureTraining = async (payload) => {
      const existing = await Training.findOne({ title: payload.title });
      if (existing) return existing;
      return Training.create(payload);
    };

    const [training1, training2, training3] = await Promise.all([
      ensureTraining({
        title: 'Secure MERN Architecture & OWASP Best Practices',
        description:
          'Hands-on workshop covering JWT lifecycle, MongoDB query sanitization, role-based access control, and production API hardening.',
        category: 'Technical',
        trainingDate: t1Date,
        duration: '4 Hours',
        instructor: 'Rohan Verma',
        location: 'Virtual / Zoom Room 2',
        maxParticipants: 25,
        status: 'Upcoming',
        createdBy: engManager.user._id,
      }),
      ensureTraining({
        title: 'Design Systems & Accessible SaaS Interfaces',
        description:
          'Learn practical component architecture, WCAG contrast standards, and responsive grid patterns with Bootstrap 5.',
        category: 'Design & UX',
        trainingDate: t2Date,
        duration: '3 Hours',
        instructor: 'Meera Nair',
        location: 'Studio B / Hybrid',
        maxParticipants: 20,
        status: 'Upcoming',
        createdBy: productManager.user._id,
      }),
      ensureTraining({
        title: 'Workplace Compliance & Data Privacy Essentials',
        description:
          'Mandatory annual refresher on information security, workplace ethics, and employee privacy standards.',
        category: 'Compliance',
        trainingDate: t3Date,
        duration: '2 Hours',
        instructor: 'Ananya Sharma',
        location: 'StaffSync Learning Portal',
        maxParticipants: 50,
        status: 'Completed',
        createdBy: hrAdmin.user._id,
      }),
    ]);

    const regPairs = [
      { training: training1._id, employee: emp1.employee._id, participationStatus: 'Registered' },
      { training: training1._id, employee: emp2.employee._id, participationStatus: 'Registered' },
      { training: training2._id, employee: emp3.employee._id, participationStatus: 'Registered' },
      { training: training3._id, employee: emp1.employee._id, participationStatus: 'Completed' },
      { training: training3._id, employee: emp2.employee._id, participationStatus: 'Completed' },
    ];

    for (const pair of regPairs) {
      const exists = await TrainingRegistration.findOne({
        training: pair.training,
        employee: pair.employee,
      })
        .select('_id')
        .lean();
      if (!exists) {
        await TrainingRegistration.create(pair);
      }
    }

    console.log('\nSafe non-destructive seed completed!');
    if (hrAdmin.created) {
      console.log(`  Created HR Admin : hr@staffsync.com | Password: ${hrPassword}`);
    } else {
      console.log('  HR Admin (hr@staffsync.com) already existed and was preserved.');
    }
    if (engManager.created) {
      console.log(`  Created Manager  : manager@staffsync.com | Password: ${managerPassword}`);
    } else {
      console.log('  Manager (manager@staffsync.com) already existed and was preserved.');
    }
    if (emp1.created) {
      console.log(`  Created Employee : employee@staffsync.com | Password: ${employeePassword}`);
    } else {
      console.log('  Employee (employee@staffsync.com) already existed and was preserved.');
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

runSeed();
