import api from './api';

export async function getKeys() {
  const res = await api.get('/keys');
  return res.data;
}

export async function revokeKey(id) {
  const res = await api.delete(`/keys/${id}`);
  return res.data;
}
