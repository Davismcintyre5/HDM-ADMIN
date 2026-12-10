import axios from 'axios';

const API_ROOT_URL = (import.meta.env.VITE_NEXGUARD_API || 'http://localhost:5000')
  .replace(/\/+$/, '')
  .replace(/\/(?:api\/)?admin$/, '')
  .replace(/\/api$/, '');
const BASE_URL = `${API_ROOT_URL}/admin`;
export const AUTH_BASE_URL = (
  import.meta.env.VITE_NEXGUARD_AUTH_API || `${API_ROOT_URL}/api`
).replace(/\/+$/, '');

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status >= 500 || !status) {
      console.error(`[ERROR] ${status || 'NETWORK'} — ${error.config?.url}`, error.response?.data?.message || error.message);
    }
    return Promise.reject(error);
  }
);

export function setAuthToken(token) {
  if (token) api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  else delete api.defaults.headers.common['Authorization'];
}

let isRefreshing = false;
let refreshSubscribers = [];
let logoutHandler = () => {};
let interceptorsConfigured = false;

function onRefreshed(token) { refreshSubscribers.forEach(cb => cb(token)); refreshSubscribers = []; }
function addRefreshSubscriber(cb) { refreshSubscribers.push(cb); }

export function setupInterceptors(logoutFn) {
  logoutHandler = logoutFn;
  if (interceptorsConfigured) return;
  interceptorsConfigured = true;

  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;
      if (error.response?.status !== 401 || originalRequest._retry) return Promise.reject(error);
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          addRefreshSubscriber((token) => {
            if (!token) return reject(new Error('Session expired'));
            originalRequest.headers['Authorization'] = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const refreshToken = localStorage.getItem('nexguard_refresh_token');
        if (!refreshToken) throw new Error('No refresh token');
        const res = await axios.post(`${AUTH_BASE_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefresh } = res.data;
        if (!accessToken || !newRefresh) throw new Error('Invalid token refresh response');
        localStorage.setItem('nexguard_token', accessToken);
        localStorage.setItem('nexguard_refresh_token', newRefresh);
        setAuthToken(accessToken);
        onRefreshed(accessToken);
        originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshErr) {
        onRefreshed(null);
        logoutHandler();
        return Promise.reject(new Error('Session expired'));
      } finally { isRefreshing = false; }
    }
  );
}

export default api;