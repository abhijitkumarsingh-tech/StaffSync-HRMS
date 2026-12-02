import api from './api';

export const getLeaves = async (params = {}) => {
  const { data } = await api.get('/leaves', { params });
  return data.data;
};

export const applyLeave = async (payload) => {
  const { data } = await api.post('/leaves', payload);
  return data;
};

export const reviewLeave = async (id, payload) => {
  const { data } = await api.patch(`/leaves/${id}/review`, payload);
  return data;
};

export const cancelLeave = async (id) => {
  const { data } = await api.delete(`/leaves/${id}`);
  return data;
};
