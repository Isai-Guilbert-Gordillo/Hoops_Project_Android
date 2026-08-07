import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, setToken, removeToken, getToken } from '../api/client';
import { signInWithGoogle, signOutFromGoogle } from '../auth/google';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // Un usuario nuevo de Google entra sin haber elegido rol: se marca aqui para
  // mandarlo al onboarding aunque ya este logueado.
  const [pendingRole, setPendingRole] = useState(false);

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

  // Login con Google: el modulo nativo da el idToken, el backend lo verifica y
  // devuelve el mismo { token, user } que /login. Devuelve null si se cancela.
  async function loginWithGoogle() {
    const idToken = await signInWithGoogle();
    if (!idToken) return null;
    const data = await api('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    await setToken(data.token);
    // isNew = el backend acaba de crear la cuenta -> falta elegir rol.
    if (data.isNew) setPendingRole(true);
    setUser(data.user);
    return data.user;
  }

  // Fija el rol del usuario logueado (usado por el onboarding tras entrar con
  // Google) y lo saca del estado pendiente.
  async function chooseRole(role) {
    const updated = await api('/api/auth/role', {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
    setUser(updated);
    setPendingRole(false);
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
    setPendingRole(false);
    await removeToken().catch(() => {});
    await signOutFromGoogle();
    api('/api/auth/logout', { method: 'POST' }).catch(() => {});
  }

  return (
    <AuthContext.Provider value={{ user, loading, pendingRole, login, loginWithGoogle, chooseRole, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
