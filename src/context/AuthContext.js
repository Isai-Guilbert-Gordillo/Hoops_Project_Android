import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, setToken, removeToken, getToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      const data = await api('/api/auth/me');
      setUser(data);
    } catch {
      await removeToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    await setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  // El backend no devuelve token al registrar, asi que se inicia sesion enseguida.
  async function register(fields) {
    await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(fields),
    });
    return login(fields.email, fields.password);
  }

  // La sesion nativa vive en el token local, no en la cookie: se cierra al
  // instante y el aviso al servidor va sin bloquear (Render puede tardar 90s).
  async function logout() {
    setUser(null);
    await removeToken().catch(() => {});
    api('/api/auth/logout', { method: 'POST' }).catch(() => {});
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
