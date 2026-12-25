import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import { loginUser, registerUser, fetchHealth } from '../services/api';

const AuthContext = createContext(null);

function restoreUserFromStorage() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const decoded = jwtDecode(token);
    if (decoded?.exp && decoded.exp * 1000 > Date.now()) {
      return {
        id: decoded.id,
        email: decoded.email,
        name: decoded.name,
        isAdmin: Boolean(decoded.isAdmin),
      };
    }
    localStorage.removeItem('token');
  } catch {
    localStorage.removeItem('token');
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => restoreUserFromStorage());
  const [backendStatus, setBackendStatus] = useState(null);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((data) => {
        if (active) setBackendStatus(data);
      })
      .catch(() => {
        if (active) setBackendStatus({ ok: false, storage: 'unavailable', authConfigured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginUser({ email, password });
    localStorage.setItem('token', data.token);
    const decoded = jwtDecode(data.token);
    const nextUser = data.user || {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      isAdmin: Boolean(decoded.isAdmin),
    };
    setUser(nextUser);
    return nextUser;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    return registerUser({ name, email, password });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: Boolean(user?.isAdmin),
        backendStatus,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
