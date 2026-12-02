import api from './api';

export const getEmployees = async (params = {}) => {
  const { data } = await api.get('/employees', { params });
  return data.data;
};

export const getManagersList = async () => {
  const { data } = await api.get('/employees/managers');
  return data.data;
};

export const getEmployeeById = async (id) => {
  const { data } = await api.get(`/employees/${id}`);
  return data.data;
};

export const createEmployee = async (payload) => {
  const { data } = await api.post('/employees', payload);
  return data;
};

export const createManager = async (payload) => {
  const { data } = await api.post('/employees/managers', payload);
  return data;
};

export const updateEmployee = async (id, payload) => {
  const { data } = await api.put(`/employees/${id}`, payload);
  return data;
};

export const updateMyProfile = async (payload) => {
  const { data } = await api.put('/employees/me/profile', payload);
  return data;
};

export const deleteEmployee = async (id, permanent = false) => {
  const { data } = await api.delete(`/employees/${id}`, {
    params: { permanent: permanent ? 'true' : 'false' },
  });
  return data;
};
