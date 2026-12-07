import api from './api';

export async function getClientProjects(params) {
  const res = await api.get('/client-projects', { params });
  return res.data;
}

export async function getClientProject(id) {
  const res = await api.get(`/client-projects/${id}`);
  return res.data;
}

export async function createClientProject(data) {
  const res = await api.post('/client-projects', data);
  return res.data;
}

export async function updateClientProject(id, data) {
  const res = await api.put(`/client-projects/${id}`, data);
  return res.data;
}

export async function addClientProjectTask(id, data) {
  const res = await api.post(`/client-projects/${id}/tasks`, data);
  return res.data;
}

export async function updateClientProjectTask(id, taskId, data) {
  const res = await api.patch(`/client-projects/${id}/tasks/${taskId}`, data);
  return res.data;
}

export async function addClientProjectPayment(id, data) {
  const res = await api.post(`/client-projects/${id}/payments`, data);
  return res.data;
}
