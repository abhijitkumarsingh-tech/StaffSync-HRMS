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
const { toDateKey, normalizeDateOnly } = require('../utils/dateHelpers');

dotenv.config();

const createStaffAccount = async ({
  employeeId,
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
  const user = await User.create({
    email,
    password,
    role,
    isActive: true,
  });

  const employee = await Employee.create({
    employeeId,
    user: user._id,
    firstName,
    lastName,
    email,
    phone,
    address,
    department,
    designation,
    manager,
    joiningDate,
    employmentStatus: 'Active',
  });

  user.employee = employee._id;
  await user.save();

  return { user, employee };
};

const runSeed = async () => {
  try {
    await connectDB();

    console.log('Clearing existing StaffSync collections...');
    await Promise.all([
      TrainingRegistration.deleteMany({}),
      Training.deleteMany({}),
      Announcement.deleteMany({}),
      Attendance.deleteMany({}),
      LeaveRequest.deleteMany({}),
      Department.deleteMany({}),
      Employee.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('Creating departments...');
    const [hrDept, engDept, productDept, opsDept] = await Department.create([
      {
        name: 'Human Resources',
        code: 'HR',
        description: 'People operations, talent acquisition, compliance, and employee wellbeing.',
      },
      {
        name: 'Engineering',
        code: 'ENG',
        description: 'Core software engineering, platform architecture, and quality assurance.',
      },
      {
        name: 'Product & Design',
        code: 'PRD',
        description: 'Product strategy, UX/UI design systems, and customer research.',
      },
      {
        name: 'Operations & Finance',
        code: 'OPS',
        description: 'Business operations, payroll coordination, and vendor management.',
      },
    ]);

    console.log('Creating HR, Manager, and Employee accounts...');
    const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'StaffSync@123';

    const hrAdmin = await createStaffAccount({
      employeeId: 'EMP-1001',
      firstName: 'Ananya',
      lastName: 'Sharma',
      email: 'hr@staffsync.com',
      password: defaultPassword,
      role: 'hr',
      phone: '+91 98765 43210',
      address: '42 Corporate Park, Bengaluru',
      department: hrDept._id,
      designation: 'Head of People Operations',
      joiningDate: new Date('2022-03-15'),
    });

    const engManager = await createStaffAccount({
      employeeId: 'EMP-1002',
      firstName: 'Rohan',
      lastName: 'Verma',
      email: 'manager@staffsync.com',
      password: defaultPassword,
      role: 'manager',
      phone: '+91 98765 43211',
      address: '18 Tech Enclave, Bengaluru',
      department: engDept._id,
      designation: 'Engineering Manager',
      manager: hrAdmin.employee._id,
      joiningDate: new Date('2022-07-01'),
    });

    const productManager = await createStaffAccount({
      employeeId: 'EMP-1003',
      firstName: 'Meera',
      lastName: 'Nair',
      email: 'meera.manager@staffsync.com',
      password: defaultPassword,
      role: 'manager',
      phone: '+91 98765 43212',
      address: '9 Innovation Hub, Pune',
      department: productDept._id,
      designation: 'Product Lead',
      manager: hrAdmin.employee._id,
      joiningDate: new Date('2023-01-10'),
    });

    // Assign department heads
    hrDept.head = hrAdmin.employee._id;
    engDept.head = engManager.employee._id;
    productDept.head = productManager.employee._id;
    await Promise.all([hrDept.save(), engDept.save(), productDept.save()]);

    const emp1 = await createStaffAccount({
      employeeId: 'EMP-1004',
      firstName: 'Aarav',
      lastName: 'Patel',
      email: 'employee@staffsync.com',
      password: defaultPassword,
      role: 'employee',
      phone: '+91 98765 43213',
      address: '215 Residency Road, Bengaluru',
      department: engDept._id,
      designation: 'Senior Full-Stack Developer',
      manager: engManager.employee._id,
      joiningDate: new Date('2023-06-12'),
    });

    const emp2 = await createStaffAccount({
      employeeId: 'EMP-1005',
      firstName: 'Priya',
      lastName: 'Kulkarni',
      email: 'priya.k@staffsync.com',
      password: defaultPassword,
      role: 'employee',
      phone: '+91 98765 43214',
      address: '77 Baner Street, Pune',
      department: engDept._id,
      designation: 'Frontend Engineer',
      manager: engManager.employee._id,
      joiningDate: new Date('2024-02-05'),
    });

    const emp3 = await createStaffAccount({
      employeeId: 'EMP-1006',
      firstName: 'Vikram',
      lastName: 'Singh',
      email: 'vikram.s@staffsync.com',
      password: defaultPassword,
      role: 'employee',
      phone: '+91 98765 43215',
      address: '14 Sector 62, Noida',
      department: productDept._id,
      designation: 'UI/UX Designer',
      manager: productManager.employee._id,
      joiningDate: new Date('2024-05-20'),
    });

    const emp4 = await createStaffAccount({
      employeeId: 'EMP-1007',
      firstName: 'Sneha',
      lastName: 'Reddy',
      email: 'sneha.r@staffsync.com',
      password: defaultPassword,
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

    console.log('Creating sample attendance records for the past 5 days...');
    const attendanceDocs = [];
    for (let dayOffset = 5; dayOffset >= 1; dayOffset -= 1) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - dayOffset);
      const dateKey = toDateKey(targetDate);

      allStaff.forEach((emp, idx) => {
        const isLate = (idx + dayOffset) % 5 === 0;
        const isAbsent = idx === 6 && dayOffset === 2;
        const checkIn = isAbsent
          ? null
          : new Date(`${dateKey}T${isLate ? '09:48:00' : '09:05:00'}`);
        const checkOut = isAbsent ? null : new Date(`${dateKey}T18:10:00`);

        attendanceDocs.push({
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
      });
    }
    await Attendance.insertMany(attendanceDocs);

    console.log('Creating sample leave requests...');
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

    console.log('Creating company announcements...');
    await Announcement.create([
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
    ]);

    console.log('Creating training programs and registrations...');
    const t1Date = new Date();
    t1Date.setDate(t1Date.getDate() + 5);
    const t2Date = new Date();
    t2Date.setDate(t2Date.getDate() + 12);
    const t3Date = new Date();
    t3Date.setDate(t3Date.getDate() - 7);

    const [training1, training2, training3] = await Training.create([
      {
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
      },
      {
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
      },
      {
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
      },
    ]);

    await TrainingRegistration.create([
      {
        training: training1._id,
        employee: emp1.employee._id,
        participationStatus: 'Registered',
      },
      {
        training: training1._id,
        employee: emp2.employee._id,
        participationStatus: 'Registered',
      },
      {
        training: training2._id,
        employee: emp3.employee._id,
        participationStatus: 'Registered',
      },
      {
        training: training3._id,
        employee: emp1.employee._id,
        participationStatus: 'Completed',
      },
      {
        training: training3._id,
        employee: emp2.employee._id,
        participationStatus: 'Completed',
      },
    ]);

    console.log('\nSeed completed successfully!');
    console.log('Sample login credentials (password: ' + defaultPassword + '):');
    console.log('  HR Admin : hr@staffsync.com');
    console.log('  Manager  : manager@staffsync.com');
    console.log('  Employee : employee@staffsync.com');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

runSeed();
