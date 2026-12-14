# StaffSync — Modern Human Resource Management System (HRMS)

StaffSync is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) Human Resource Management System built with **Bootstrap 5**, **JWT authentication**, **bcrypt.js** password hashing, and **Role-Based Access Control (RBAC)** for **HR Administrators**, **Managers**, and **Employees**.

---

## Features

### Role-Based Dashboards & Permissions
- **HR Administrator**
  - Organization-wide analytics (Total/Active Employees, Present/Absent Today, Pending Leaves, Departments, 7-day Attendance Trend, Department Headcount Chart).
  - Full Employee CRUD with automatic sequential Employee ID generation (`EMP-1001`, `EMP-1002`, ...), department & manager assignment, search, filter, sort, account deactivation, and permanent deletion.
  - Department management (create, edit, assign department head, delete).
  - Leave management across the entire organization with approval/rejection workflows and leave balance updates.
  - Organization-wide attendance monitoring, manual attendance marking/correction, and monthly attendance reports with CSV export.
  - Publish, edit, and delete company announcements with Important flags.
  - Monitor all training programs and participant statuses.
- **Manager**
  - Team analytics (Team Size, Team Present Today, Pending Team Leaves, Upcoming Trainings, Team Attendance Donut Chart).
  - View assigned direct reports and their profiles.
  - Approve or reject team leave requests with required rejection comments.
  - Monitor team attendance logs and monthly team attendance reports.
  - Create and manage training programs and track participant completion statuses.
  - View company announcements.
- **Employee**
  - Personalized dashboard with leave balances, today's attendance status, quick Check-In/Check-Out, monthly attendance breakdown, announcements, and upcoming trainings.
  - View personal profile, department, and reporting manager details; update permitted personal info (phone, address, emergency contact) and change password.
  - Apply for leave (`Casual Leave`, `Sick Leave`, `Annual Leave`, `Emergency Leave`) with live duration calculation, date validation, balance check, and overlap prevention; withdraw pending requests.
  - Daily attendance Check-In and Check-Out with automatic late detection (after 09:30 AM) and duplicate entry prevention.
  - Browse and register for upcoming/ongoing training programs and track participation status.

---

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript (ES6+), React 18, Bootstrap 5, Bootstrap Icons, React Router DOM v6, Axios, Vite
- **Backend:** Node.js, Express.js, RESTful APIs, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
- **Database:** MongoDB & Mongoose ODM

---

## System Requirements

- **Node.js** v18.x or higher
- **npm** v9.x or higher
- **MongoDB** Community Server (local) or **MongoDB Atlas** cluster
- **Git** and **Postman** (for API testing)

---

## Project Structure

```text
staffsync/
├── client/                     # React + Bootstrap 5 Frontend (Vite)
│   ├── src/
│   │   ├── assets/styles/      # Custom SaaS theme (Navy Blue, Teal, White, Slate)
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
│   ├── controllers/            # Business logic for all 6 modules + dashboard
│   ├── middleware/             # JWT protect, RBAC authorize, centralized error handler
│   ├── models/                 # 8 Mongoose schemas (User, Employee, Department, LeaveRequest, Attendance, Announcement, Training, TrainingRegistration)
│   ├── routes/                 # Express routers
│   ├── utils/                  # Token generator, Employee ID generator, date helpers, DB seeder
│   ├── .env.example
│   ├── server.js
│   └── package.json
├── postman/                    # Postman v2.1 API collection
├── .gitignore
├── package.json
└── README.md
```

---

## Installation & Setup

### 1. Clone the repository
```bash
git clone <your-github-repo-url>
cd staffsync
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
```

**Frontend (`client/.env`):** Copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Database Configuration & Optional Seed Data
Ensure MongoDB is running locally or use your MongoDB Atlas connection string in `server/.env`.

To populate realistic sample Departments, HR, Managers, Employees, Leaves, Attendance, Announcements, and Trainings:
```bash
npm run seed
```
> Alternatively, start the app with an empty database and use the **Initial HR Workspace Setup** (`/register`) flow in the UI to create your first HR Administrator account.

### 5. Run the Application
Open two terminals:
```bash
# Terminal 1 — Backend API (port 5000)
npm run dev:server

# Terminal 2 — React Frontend (port 5173)
npm run dev:client
```

---

## Database Schema Overview

1. **Users**: Authentication credentials (`email`, hashed `password`, `role`, `isActive`, `employee` ref, `lastLogin`)
2. **Employees**: HR records (`employeeId`, `user` ref, `firstName`, `lastName`, `email`, `phone`, `address`, `department` ref, `designation`, `manager` ref, `joiningDate`, `employmentStatus`, `leaveBalance`, `emergencyContact`)
3. **Departments**: Organizational units (`name`, `code`, `description`, `head` ref, `isActive`)
4. **LeaveRequests**: Leave workflows (`employee`, `department`, `manager`, `leaveType`, `startDate`, `endDate`, `totalDays`, `reason`, `status`, `reviewedBy`, `reviewComment`, `reviewedAt`)
5. **Attendance**: Daily logs (`employee`, `dateKey` unique per employee, `date`, `checkIn`, `checkOut`, `workHours`, `status`, `notes`, `markedBy`)
6. **Announcements**: Company news (`title`, `description`, `category`, `isImportant`, `publishedAt`, `createdBy`, `isActive`)
7. **Trainings**: L&D programs (`title`, `description`, `category`, `trainingDate`, `duration`, `instructor`, `location`, `maxParticipants`, `status`, `createdBy`)
8. **TrainingRegistrations**: Enrollments (`training` & `employee` unique pair, `registeredAt`, `participationStatus`, `notes`)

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

Import `postman/StaffSync_HRMS.postman_collection.json` into Postman to test all endpoints.

---

## Deployment Guide

### Backend on Render
1. Push the repository to GitHub (ensure `.env` is ignored).
2. Create a new **Web Service** on Render pointing to the `server` root directory.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables in Render: `NODE_ENV=production`, `MONGO_URI=<MongoDB Atlas URI>`, `JWT_SECRET=<strong secret>`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=<Your Vercel Frontend URL>`.

### Frontend on Vercel
1. Import the GitHub repository into Vercel and set the **Root Directory** to `client`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
4. `client/vercel.json` is preconfigured for React Router SPA rewrites.

---

## Demo & Repository

- **Live Demo URL:** `<Add Vercel Demo URL after deployment>`
- **API Base URL:** `<Add Render API URL after deployment>`
- **GitHub Repository:** `<Add GitHub Repository URL>`

---

## Screenshots

- *HR Admin Dashboard (KPIs, Attendance Trend, Department Distribution)* — Add screenshot after running locally
- *Manager Team & Leave Approval Console* — Add screenshot after running locally
- *Employee Self-Service Portal & Attendance Check-In* — Add screenshot after running locally
