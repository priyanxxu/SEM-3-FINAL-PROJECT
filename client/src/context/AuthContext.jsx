import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('fm_token'));
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const saved = localStorage.getItem('fm_token');
    if (!saved) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await authService.me();
      setUser(data.user);
      setToken(saved);
    } catch (_err) {
      localStorage.removeItem('fm_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    const onUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('fm:unauthorized', onUnauthorized);
    return () => window.removeEventListener('fm:unauthorized', onUnauthorized);
  }, []);

  const persistAuth = (nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem('fm_token', nextToken);
      setToken(nextToken);
    }
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    persistAuth(data.token, data.user);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    persistAuth(data.token, data.user);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (_err) {
      // Ignore network errors on logout
    }
    localStorage.removeItem('fm_token');
    setToken(null);
    setUser(null);
  };

  const updateUser = (nextUser) => {
    setUser((prev) => (typeof nextUser === 'function' ? nextUser(prev) : nextUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateUser,
        persistAuth,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
