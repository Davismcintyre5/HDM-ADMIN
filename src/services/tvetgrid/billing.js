import api from './api';

export async function getPayments(params) {
  const res = await api.get('/payments', { params });
  return res.data;
}

export async function getPayment(id) {
  const res = await api.get(`/payments/${id}`);
  return res.data;
}

export async function getPaymentStats() {
  const res = await api.get('/payments/stats');
  return res.data;
}

export async function markPaymentPaid(id, receipt) {
  const res = await api.post(`/payments/${id}/mark-paid`, receipt ? { receipt } : {});
  return res.data;
}

export async function getInvoices(params) {
  const res = await api.get('/invoices', { params });
  return res.data;
}

export async function getInvoice(id) {
  const res = await api.get(`/invoices/${id}`);
  return res.data;
}

export async function createInvoice(data) {
  const res = await api.post('/invoices', data);
  return res.data;
}

export async function cancelInvoice(id) {
  const res = await api.post(`/invoices/${id}/cancel`);
  return res.data;
}
