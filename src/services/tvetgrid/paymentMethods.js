import api from './api';

export async function getPaymentMethods() {
  const res = await api.get('/payment-methods');
  return res.data;
}

export async function updatePaymentMethod(code, data) {
  const res = await api.patch(`/payment-methods/${code}`, data);
  return res.data;
}
