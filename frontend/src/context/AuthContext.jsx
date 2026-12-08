import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { apiRequest } from '../api/client.js';

const AuthContext = createContext(null);
const STORAGE_KEY = 'medislot_auth';
const EMPTY = { user: null, token: null, role: null };

// Read the exp claim from the JWT payload (no secret needed to read it)
function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

// Restore the session after a page refresh (only if the token is still valid)
function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.token && !isTokenExpired(saved.token)) return saved;
  } catch {
    /* ignore corrupted storage */
  }
  localStorage.removeItem(STORAGE_KEY);
  return EMPTY;
}

export function AuthProvider({ children }) {
  // Global auth state: { user, token, role }
  const [auth, setAuth] = useState(loadSession);

  const saveSession = useCallback((token, user) => {
    const session = { user, token, role: user.role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    setAuth(session);
    return user;
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });
      return saveSession(res.data.token, res.data.user);
    },
    [saveSession]
  );

  const register = useCallback(
    async (details) => {
      const res = await apiRequest('/auth/register', { method: 'POST', body: details });
      return saveSession(res.data.token, res.data.user);
    },
    [saveSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(EMPTY);
  }, []);

  const value = useMemo(() => ({ ...auth, login, register, logout }), [auth, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook so components can read { user, token, role, login, logout }
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
