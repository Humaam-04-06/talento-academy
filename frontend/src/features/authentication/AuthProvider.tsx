import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loginRequest, registerRequest } from '@/services/authApi';
import type { AuthUser, LoginPayload, RegisterPayload } from '@/types/auth';

const TOKEN_KEY = 'talento.auth.token';
const USER_KEY = 'talento.auth.user';
const REMEMBER_KEY = 'talento.auth.remember';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (payload: LoginPayload, remember: boolean) => Promise<AuthUser>;
  register: (payload: RegisterPayload, remember?: boolean) => Promise<AuthUser>;
  establishSession: (user: AuthUser, token: string, remember?: boolean) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): { user: AuthUser | null; token: string | null } {
  const remember = localStorage.getItem(REMEMBER_KEY) === 'true';
  const store = remember ? localStorage : sessionStorage;
  const token = store.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
  const rawUser = store.getItem(USER_KEY) ?? localStorage.getItem(USER_KEY) ?? sessionStorage.getItem(USER_KEY);

  if (!token || !rawUser) {
    return { user: null, token: null };
  }

  try {
    return { user: JSON.parse(rawUser) as AuthUser, token };
  } catch {
    return { user: null, token: null };
  }
}

function persistAuth(user: AuthUser, token: string, remember: boolean) {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.setItem(REMEMBER_KEY, String(remember));

  const store = remember ? localStorage : sessionStorage;
  store.setItem(TOKEN_KEY, token);
  store.setItem(USER_KEY, JSON.stringify(user));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [{ user, token }, setAuth] = useState(readStoredAuth);

  const login = useCallback(async (payload: LoginPayload, remember: boolean) => {
    const result = await loginRequest(payload);
    persistAuth(result.user, result.token, remember);
    setAuth({ user: result.user, token: result.token });
    return result.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload, remember = true) => {
    const result = await registerRequest(payload);
    persistAuth(result.user, result.token, remember);
    setAuth({ user: result.user, token: result.token });
    return result.user;
  }, []);

  const establishSession = useCallback((nextUser: AuthUser, nextToken: string, remember = true) => {
    persistAuth(nextUser, nextToken, remember);
    setAuth({ user: nextUser, token: nextToken });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    setAuth({ user: null, token: null });
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      establishSession,
      logout,
    }),
    [user, token, login, register, establishSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
