import api from './api';

export const getTrainings = async (params = {}) => {
  const { data } = await api.get('/trainings', { params });
  return data.data;
};

export const createTraining = async (payload) => {
  const { data } = await api.post('/trainings', payload);
  return data;
};

export const updateTraining = async (id, payload) => {
  const { data } = await api.put(`/trainings/${id}`, payload);
  return data;
};

export const deleteTraining = async (id) => {
  const { data } = await api.delete(`/trainings/${id}`);
  return data;
};

export const registerForTraining = async (id) => {
  const { data } = await api.post(`/trainings/${id}/register`);
  return data;
};

export const cancelTrainingRegistration = async (id) => {
  const { data } = await api.delete(`/trainings/${id}/register`);
  return data;
};

export const getTrainingParticipants = async (id) => {
  const { data } = await api.get(`/trainings/${id}/participants`);
  return data.data;
};

export const updateParticipationStatus = async (registrationId, payload) => {
  const { data } = await api.patch(`/trainings/registrations/${registrationId}`, payload);
  return data;
};

export const getMyTrainingRegistrations = async () => {
  const { data } = await api.get('/trainings/my-registrations');
  return data.data;
};
