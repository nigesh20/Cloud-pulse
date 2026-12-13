import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../api/instanceApi';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [authLoading, setAuthLoading] = useState(false);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(AUTH_TOKEN_KEY, nextToken);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('cloudpulse:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('cloudpulse:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  const login = useCallback(
    async (credentials) => {
      setAuthLoading(true);
      try {
        const res = await authApi.login(credentials);
        persistSession(res.token, res.user);
        return res;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      setAuthLoading(true);
      try {
        const res = await authApi.register(payload);
        persistSession(res.token, res.user);
        return res;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession]
  );

  const demoLogin = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await authApi.demoLogin();
      persistSession(res.token, res.user);
      return res;
    } finally {
      setAuthLoading(false);
    }
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        authLoading,
        login,
        register,
        demoLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
