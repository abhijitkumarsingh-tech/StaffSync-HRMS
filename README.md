# StaffSync — Modern Human Resource Management System (HRMS)

StaffSync is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) Human Resource Management System built with **Bootstrap 5**, **JWT authentication**, **bcrypt.js** password hashing, and **Role-Based Access Control (RBAC)** for **HR Administrators**, **Managers**, and **Employees**.

- **Live Frontend:** [staff-sync-hrms-delta.vercel.app](https://staff-sync-hrms-delta.vercel.app)
- **GitHub Repository:** [github.com/abhijitkumarsingh-tech/StaffSync-HRMS](https://github.com/abhijitkumarsingh-tech/StaffSync-HRMS)

---

## Features

### Role-Based Dashboards & Permissions
- **HR Administrator**
  - Organization-wide analytics (Total/Active Employees, Present/Absent Today, Pending Leaves, Departments, 7-day Attendance Trend, Department Headcount Chart).
  - Full Employee CRUD with sequential Employee ID generation (`EMP-1001`, `EMP-1002`, ...), department & manager assignment, search, filter, sort, deactivation, and deletion.
  - Department management (create, edit, assign department head, delete).
  - Organization-wide leave approvals/rejections with leave balance updates.
  - Attendance monitoring, manual attendance marking, and monthly CSV attendance reports.
  - Company announcements management and training program oversight.
- **Manager**
  - Team analytics (Team Size, Team Present Today, Pending Team Leaves, Upcoming Trainings, Team Attendance Donut Chart).
  - View assigned direct reports, review team leave requests with comments, monitor team attendance reports, and manage team trainings.
- **Employee**
  - Personalized dashboard with leave balances, today's attendance status, quick Check-In/Check-Out, monthly breakdown, announcements, and training registrations.
  - Leave requests (`Casual`, `Sick`, `Annual`, `Emergency`) with duration/balance validation and overlap checks, plus password reset & profile updates.

---

## Technology Stack

- **Frontend:** React 18, Vite, React Router DOM v6, Axios, Bootstrap 5, Bootstrap Icons
- **Backend:** Node.js, Express.js, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`, Resend (password reset email delivery)
- **Database:** MongoDB & Mongoose ODM
- **Testing & API Docs:** `node:test` (`server/tests/server.test.js`) & Postman Collection (`postman/StaffSync_HRMS.postman_collection.json`)

---

## System Requirements

- **Node.js** v18.x or higher
- **npm** v9.x or higher
- **MongoDB** Community Server (local) or **MongoDB Atlas** cluster

---

## Project Structure

```text
StaffSync-HRMS/
├── client/                     # React + Bootstrap 5 Frontend (Vite)
│   ├── src/
│   │   ├── assets/styles/      # Custom dark navy/emerald SaaS theme
│   │   ├── components/         # Reusable UI, charts, layout, RBAC route guards
│   │   ├── context/            # AuthContext & ToastContext
│   │   ├── hooks/              # useAuth, useToast, useDebounce
│   │   ├── layouts/            # DashboardLayout
│   │   ├── pages/              # Auth, Dashboard, Employees, Departments, Leaves, Attendance, Announcements, Training, Profile
│   │   ├── routes/             # AppRoutes
│   │   ├── services/           # Axios API layer
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── server/                     # Node.js + Express + Mongoose Backend
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Business logic for auth, dashboard, HR modules
│   ├── middleware/             # JWT protect, RBAC authorize, rate limiting, error handler
│   ├── models/                 # 8 Mongoose schemas (User, Employee, Department, LeaveRequest, Attendance, Announcement, Training, TrainingRegistration)
│   ├── routes/                 # Express routers
│   ├── tests/                  # Automated backend tests (node:test)
│   ├── utils/                  # Token, Employee ID, regex escape, date, email, and seed helpers
│   ├── .env.example
│   ├── server.js
│   └── package.json
├── postman/                    # Postman v2.1 API collection
├── .gitignore
├── package.json
├── render.yaml
└── README.md
```

---

## Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/abhijitkumarsingh-tech/StaffSync-HRMS.git
cd StaffSync-HRMS
```

### 2. Install dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables

**Backend (`server/.env`):** Copy `server/.env.example` to `server/.env` and update values:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/staffsync_hrms
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
RESEND_API_KEY=replace_with_resend_api_key_or_leave_blank_for_dev_logs
EMAIL_FROM=onboarding@resend.dev
```

**Frontend (`client/.env`):** Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Seed Sample Data (Optional)
```bash
npm run seed
```
> Alternatively, start with an empty database and use `/register` (**Initial HR Workspace Setup**) to create the first HR Administrator account.

### 5. Run Locally
```bash
# Terminal 1 — Backend API (port 5000)
npm run dev:server

# Terminal 2 — React Frontend (port 5173)
npm run dev:client
```

### 6. Run Backend Tests
```bash
npm run test:server
```

---

## Database Schema Overview

1. **Users**: Authentication credentials, `role`, `isActive`, `employee` ref, reset token hashes
2. **Employees**: HR records (`employeeId`, `department`, `designation`, `manager`, `leaveBalance`, `emergencyContact`)
3. **Departments**: Organizational units (`name`, `code`, `head`)
4. **LeaveRequests**: Leave workflows (`leaveType`, `startDate`, `endDate`, `status`, `reviewedBy`)
5. **Attendance**: Daily logs (`employee`, `dateKey`, `checkIn`, `checkOut`, `workHours`, `status`)
6. **Announcements**: Company announcements (`title`, `category`, `isImportant`)
7. **Trainings**: L&D programs (`title`, `trainingDate`, `maxParticipants`, `status`)
8. **TrainingRegistrations**: Enrollments (`training`, `employee`, `participationStatus`)

---

## API Overview

| Module | Base Endpoint | Key Operations |
| :--- | :--- | :--- |
| Health | `/api/health` | Service health check |
| Auth | `/api/auth` | `GET /setup-status`, `POST /register`, `POST /login`, `POST /forgot-password`, `POST /reset-password/:token`, `GET /me`, `PUT /change-password`, `POST /logout` |
| Dashboard | `/api/dashboard` | `GET /`, `GET /hr` (HR), `GET /manager` (Manager), `GET /employee` (Employee) |
| Departments | `/api/departments` | `GET /`, `POST /` (HR), `PUT /:id` (HR), `DELETE /:id` (HR) |
| Employees | `/api/employees` | `GET /` (HR/Mgr), `GET /managers` (HR), `POST /managers` (HR), `POST /` (HR), `GET /:id`, `PUT /:id` (HR), `PUT /me/profile`, `DELETE /:id` (HR) |
| Leaves | `/api/leaves` | `GET /`, `POST /`, `PATCH /:id/review` (HR/Mgr), `DELETE /:id` |
| Attendance | `/api/attendance` | `POST /check-in`, `POST /check-out`, `GET /today`, `GET /`, `POST /manual` (HR), `GET /report` (HR/Mgr) |
| Announcements | `/api/announcements` | `GET /`, `POST /` (HR), `PUT /:id` (HR), `DELETE /:id` (HR) |
| Training | `/api/trainings` | `GET /`, `POST /` (HR/Mgr), `PUT /:id`, `DELETE /:id`, `POST /:id/register`, `DELETE /:id/register`, `GET /:id/participants`, `PATCH /registrations/:registrationId` |

Import `postman/StaffSync_HRMS.postman_collection.json` into Postman to inspect and test endpoints locally.

---

## Deployment Status

- **Deployed (Vercel + Render):** Frontend live at [staff-sync-hrms-delta.vercel.app](https://staff-sync-hrms-delta.vercel.app) connected to Render backend (`render.yaml`). On the live workspace, initial HR setup is already initialized and employee/manager accounts are provisioned by HR.
- **Planned:** Public read-only demo account / guest sandbox mode for external reviewers.
