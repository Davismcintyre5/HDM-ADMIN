import { createContext, useContext, useState, useEffect } from 'react';
import { login as loginApi } from '../../services/nexguard/auth';
import { setAuthToken, setupInterceptors } from '../../services/nexguard/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try { return JSON.parse(localStorage.getItem('nexguard_admin')); } catch { return null; }
  });
  const [token, setToken] = useState(localStorage.getItem('nexguard_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token && admin?.is_admin === true) setAuthToken(token);
    else setAuthToken(null);
    setupInterceptors(() => {
      localStorage.removeItem('nexguard_token');
      localStorage.removeItem('nexguard_refresh_token');
      localStorage.removeItem('nexguard_admin');
      setAuthToken(null);
      setToken(null); setAdmin(null);
      window.location.href = '/nexguard/login';
    });
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const data = await loginApi(email, password);
    const d = data?.data || data || {};
    const authToken = d.token || d.accessToken;
    const authUser = d.user || d.admin;

    if (!authToken) throw new Error('No token received from server');
    if (authUser?.is_admin !== true) throw new Error('This account does not have admin access');

    localStorage.setItem('nexguard_token', authToken);
    localStorage.setItem('nexguard_admin', JSON.stringify(authUser));
    if (d.refreshToken) localStorage.setItem('nexguard_refresh_token', d.refreshToken);
    else localStorage.removeItem('nexguard_refresh_token');
    setAuthToken(authToken);
    setToken(authToken);
    setAdmin(authUser);
  };

  const logout = () => {
    localStorage.removeItem('nexguard_token');
    localStorage.removeItem('nexguard_refresh_token');
    localStorage.removeItem('nexguard_admin');
    setAuthToken(null);
    setToken(null); setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, token, login, logout, isAuthenticated: !!token && admin?.is_admin === true, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}