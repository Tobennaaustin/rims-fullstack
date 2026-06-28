import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, tokenStore } from '@/lib/api';
import type { ApiEnvelope, AuthUser, LoginResponse } from '@/types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    if (!tokenStore.access) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get<ApiEnvelope<AuthUser>>('/auth/me');
      setUser(data.data);
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  // Hard sign-out when the refresh flow gives up.
  useEffect(() => {
    const handler = () => {
      tokenStore.clear();
      setUser(null);
    };
    window.addEventListener('rims:session-expired', handler);
    return () => window.removeEventListener('rims:session-expired', handler);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const { data } = await api.post<ApiEnvelope<LoginResponse>>('/auth/login', { username, password });
    tokenStore.set(data.data.tokens.accessToken, data.data.tokens.refreshToken);
    setUser(data.data.user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore — we clear locally regardless
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
