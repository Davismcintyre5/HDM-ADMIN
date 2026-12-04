import api from './api';

export async function getDashboardChart(days = 30) {
  const res = await api.get('/dashboard/chart', { params: { days } });
  return res.data;
}