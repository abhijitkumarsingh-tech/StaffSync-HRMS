import api from './api';

export const getSetupStatus = async () => {
  const { data } = await api.get('/auth/setup-status');
  return data.data;
};

export const loginUser = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data.data;
};

export const registerUser = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
};

export const fetchCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data.data;
};

export const changePassword = async (payload) => {
  const { data } = await api.put('/auth/change-password', payload);
  return data;
};

export const logoutUser = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};
