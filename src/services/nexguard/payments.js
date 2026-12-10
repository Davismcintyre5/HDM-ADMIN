import api from './api';

export async function getPayments() {
  const res = await api.get('/payments');
  return res.data;
}

export async function deletePayment(id) {
  const res = await api.delete(`/payments/${id}`);
  return res.data;
}