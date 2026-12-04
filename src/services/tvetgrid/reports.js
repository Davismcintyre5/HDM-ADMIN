import api from './api';

export async function getReports(params) {
  const res = await api.get('/reports', { params });
  return res.data;
}

export async function updateReport(id, data) {
  const res = await api.patch(`/reports/${id}`, data);
  return res.data;
}
