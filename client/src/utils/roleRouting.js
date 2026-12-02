export const ROLE_DASHBOARD_PATHS = {
  hr: '/hr/dashboard',
  manager: '/manager/dashboard',
  employee: '/employee/portal',
};

/**
 * Resolve the authorized landing dashboard route for a verified backend role.
 */
export const getDashboardPathByRole = (role) => {
  return ROLE_DASHBOARD_PATHS[role] || '/login';
};
