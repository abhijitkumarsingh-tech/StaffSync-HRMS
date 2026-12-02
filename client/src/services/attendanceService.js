import api from './api';

export const checkIn = async (notes = '') => {
  const { data } = await api.post('/attendance/check-in', { notes });
  return data;
};

export const checkOut = async (notes = '') => {
  const { data } = await api.post('/attendance/check-out', { notes });
  return data;
};

export const getTodayAttendance = async () => {
  const { data } = await api.get('/attendance/today');
  return data.data;
};

export const getAttendanceRecords = async (params = {}) => {
  const { data } = await api.get('/attendance', { params });
  return data.data;
};

export const markManualAttendance = async (payload) => {
  const { data } = await api.post('/attendance/manual', payload);
  return data;
};

export const getAttendanceReport = async (params = {}) => {
  const { data } = await api.get('/attendance/report', { params });
  return data.data;
};
