import { logout, me } from '../api/auth';
import { ApiError } from '../api/client';
import type { AuthResult, UserDTO } from '../api/types';
import { clearToken, getToken, setToken } from './tokenStorage';

/**
 * App start: if a token is stored, ask the server who we are.
 * Returns the user, or null when signed out. Only a 401 (expired/revoked token) deletes the token;
 * a network error keeps it so the next start can still sign in.
 */
export async function restoreSession(): Promise<UserDTO | null> {
  try {
    const token = await getToken();
    if (!token) return null;
    return await me();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await clearToken();
    return null;
  }
}

/** After a successful login or register: keep the token and return the user. */
export async function startSession(result: AuthResult): Promise<UserDTO> {
  await setToken(result.token);
  return result.user;
}

/** Logout: tell the server (ignore failures, e.g. offline), then always delete the local token. */
export async function endSession(): Promise<void> {
  try {
    await logout();
  } catch {
    // The token is removed locally either way.
  }
  await clearToken();
}
