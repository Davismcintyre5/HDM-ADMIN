import api from './api';

export async function getUsers(params) {
  const res = await api.get('/users', { params });
  return res.data;
}

export async function getUser(id) {
  const res = await api.get(`/users/${id}`);
  return res.data;
}

export async function updateUser(id, data) {
  const res = await api.patch(`/users/${id}`, data);
  return res.data;
}

export async function changeUserRole(id, role) {
  const res = await api.patch(`/users/${id}`, { role });
  return res.data;
}

export async function disableUser(id, reason) {
  const res = await api.patch(`/users/${id}`, { active: false });
  return res.data;
}

export async function enableUser(id) {
  const res = await api.patch(`/users/${id}`, { active: true });
  return res.data;
}

export async function permanentDeleteUser(id) {
  const res = await api.delete(`/users/${id}`);
  return res.data;
}

export async function grantPlan(id, plan, days = 30) {
  const res = await api.post(`/users/${id}/grant-plan`, { plan, days });
  return res.data;
}