import api from './api';

export async function getDetailedHealth() {
  const res = await api.get('/health');
  return res.data;
}

export const getSimpleHealth = getDetailedHealth;