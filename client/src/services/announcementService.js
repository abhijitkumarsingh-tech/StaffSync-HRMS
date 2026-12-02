import api from './api';

export const getAnnouncements = async (params = {}) => {
  const { data } = await api.get('/announcements', { params });
  return data.data;
};

export const createAnnouncement = async (payload) => {
  const { data } = await api.post('/announcements', payload);
  return data;
};

export const updateAnnouncement = async (id, payload) => {
  const { data } = await api.put(`/announcements/${id}`, payload);
  return data;
};

export const deleteAnnouncement = async (id) => {
  const { data } = await api.delete(`/announcements/${id}`);
  return data;
};
