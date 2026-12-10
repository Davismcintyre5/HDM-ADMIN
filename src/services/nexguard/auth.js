import api, { AUTH_BASE_URL } from './api';

export async function login(email, password) {
  const res = await api.post(`${AUTH_BASE_URL}/auth/login`, { email, password });
  return res.data;
}