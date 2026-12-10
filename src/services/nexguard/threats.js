import api from './api';

export async function getThreats() {
  const res = await api.get('/threats');
  return res.data;
}
