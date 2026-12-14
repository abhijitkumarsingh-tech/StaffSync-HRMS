import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPathByRole } from '../utils/roleRouting';
import ProtectedRoute from '../components/common/ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import EmployeesPage from '../pages/employees/EmployeesPage';
import DepartmentsPage from '../pages/departments/DepartmentsPage';
import LeavesPage from '../pages/leaves/LeavesPage';
import AttendancePage from '../pages/attendance/AttendancePage';
import AnnouncementsPage from '../pages/announcements/AnnouncementsPage';
import TrainingPage from '../pages/training/TrainingPage';
import ProfilePage from '../pages/profile/ProfilePage';
import NotFoundPage from '../pages/NotFoundPage';

const RoleDashboardRedirect = () => {
  const { user } = useAuth();
  return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<RoleDashboardRedirect />} />
          <Route path="/dashboard" element={<RoleDashboardRedirect />} />

          <Route element={<ProtectedRoute allowedRoles={['hr']} />}>
            <Route path="/hr/dashboard" element={<DashboardPage portalRole="hr" />} />
            <Route path="/departments" element={<DepartmentsPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['manager']} />}>
            <Route path="/manager/dashboard" element={<DashboardPage portalRole="manager" />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
            <Route path="/employee/portal" element={<DashboardPage portalRole="employee" />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['hr', 'manager']} />}>
            <Route path="/employees" element={<EmployeesPage />} />
          </Route>

          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/leaves" element={<LeavesPage />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
