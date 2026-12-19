import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { login, register as registerRequest } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import type { LoginRequest, RegisterRequest, UserDTO } from '../api/types';
import { endSession, restoreSession, startSession } from './session';
import { clearToken } from './tokenStorage';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

export interface AuthContextValue {
  status: AuthStatus;
  user: UserDTO | null;
  signIn: (request: LoginRequest) => Promise<void>;
  register: (request: RegisterRequest) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<UserDTO | null>(null);

  useEffect(() => {
    let active = true;

    // Any API 401 while using the app: drop the token and go back to Login (no network call).
    setUnauthorizedHandler(() => {
      void clearToken();
      setUser(null);
      setStatus('signedOut');
    });

    restoreSession().then((restored) => {
      if (!active) return;
      setUser(restored);
      setStatus(restored ? 'signedIn' : 'signedOut');
    });

    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, []);

  const signIn = useCallback(async (request: LoginRequest) => {
    const signedInUser = await startSession(await login(request));
    setUser(signedInUser);
    setStatus('signedIn');
  }, []);

  const register = useCallback(async (request: RegisterRequest) => {
    const signedInUser = await startSession(await registerRequest(request));
    setUser(signedInUser);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    await endSession();
    setUser(null);
    setStatus('signedOut');
  }, []);

  const value = useMemo(
    () => ({ status, user, signIn, register, signOut }),
    [status, user, signIn, register, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
