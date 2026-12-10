import api from './api';

export async function getLegalDocs() {
  const res = await api.get('/legal');
  return res.data;
}

export async function createLegalDoc(data) {
  const res = await api.post('/legal', data);
  return res.data;
}

export async function updateLegalDoc(data) {
  const res = await api.post('/legal', data);
  return res.data;
}