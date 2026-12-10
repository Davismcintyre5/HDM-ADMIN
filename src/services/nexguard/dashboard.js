import api from './api';

export async function getOverview() {
  const res = await api.get('/stats');
  return res.data;
}

export async function getStats() {
  const res = await api.get('/stats');
  return res.data;
}
