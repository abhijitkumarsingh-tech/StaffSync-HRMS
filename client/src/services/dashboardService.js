import api from './api';

const ROLE_ENDPOINT_MAP = {
  hr: '/dashboard/hr',
  manager: '/dashboard/manager',
  employee: '/dashboard/employee',
};

export const getDashboardStats = async (role) => {
  const endpoint = ROLE_ENDPOINT_MAP[role] || '/dashboard';
  const { data } = await api.get(endpoint);
  return data.data;
};
