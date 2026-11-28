import api from './api';

export async function getSenders(params = {}) {
  const res = await api.get('/senders', { params });
  return res.data;
}
export async function getSender(id) {
  const res = await api.get(`/senders/${id}`);
  return res.data;
}
export async function createSender(data) {
  const res = await api.post('/senders', data);
  return res.data;
}
export async function updateSender(id, data) {
  const res = await api.put(`/senders/${id}`, data);
  return res.data;
}
export async function approveSender(id, data = {}) {
  const res = await api.put(`/senders/${id}/approve`, data);
  return res.data;
}
export async function rejectSender(id, reason) {
  const res = await api.put(`/senders/${id}/reject`, { reason });
  return res.data;
}
export async function setDefaultSender(id) {
  const res = await api.put(`/senders/${id}/default`);
  return res.data;
}
export async function deleteSender(id) {
  const res = await api.delete(`/senders/${id}`);
  return res.data;
}

// ── NEW: admin fee settlement ──────────────────────────────────────
export async function markSenderFeePaid(id, reference, method = 'manual') {
  const res = await api.patch(`/senders/client-review/${id}/payment`, {
    reference,
    method,
  });
  return res.data;
}
export async function waiveSenderFee(id, reason) {
  const res = await api.patch(`/senders/client-review/${id}/waive`, { reason });
  return res.data;
}