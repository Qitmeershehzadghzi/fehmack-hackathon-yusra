import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY } from '../lib/api';
import { authApi } from '../lib/services';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
  }, []);

  const saveSession = useCallback((data) => {
    if (!data?.token) throw new Error('The server did not return a session token');
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const refreshMe = useCallback(async () => {
    const data = await authApi.me();
    setUser(data.user);
    return data.user;
  }, []);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      if (!localStorage.getItem(TOKEN_KEY)) {
        setLoading(false);
        return;
      }
      try {
        const data = await authApi.me();
        if (active) setUser(data.user);
      } catch (error) {
        // Only discard the session when the token itself is rejected.
        if (error.status === 401 || error.status === 403) {
          localStorage.removeItem(TOKEN_KEY);
          if (active) setToken('');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    bootstrap();
    window.addEventListener('sahulat:logout', logout);
    return () => {
      active = false;
      window.removeEventListener('sahulat:logout', logout);
    };
  }, [logout]);

  const login = useCallback(
    async (email, password) => saveSession(await authApi.login({ email, password })),
    [saveSession]
  );

  const register = useCallback((payload) => authApi.register(payload).then(saveSession), [saveSession]);

  const updateProfile = useCallback(async (payload) => {
    const data = await authApi.updateMe(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const role = user?.role || 'customer';

  const value = useMemo(
    () => ({
      user,
      token,
      role,
      loading,
      login,
      register,
      logout,
      refreshMe,
      updateProfile,
      isAuthenticated: Boolean(user),
      isCustomer: role === 'customer' || role === 'user',
      isProvider: role === 'provider',
      isAdmin: role === 'admin',
    }),
    [user, token, role, loading, login, register, logout, refreshMe, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
