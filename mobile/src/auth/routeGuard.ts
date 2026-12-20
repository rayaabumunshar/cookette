import type { AuthStatus } from './AuthContext';

export const LOGIN_ROUTE = '/(auth)/login';
export const HOME_ROUTE = '/(tabs)/my-recipes';

/**
 * Where the app must send the user right now, or null to stay where they are.
 * - signed out anywhere outside the (auth) screens  -> Login
 * - signed in on a (auth) screen or at the app root -> My Recipes
 * - still loading                                    -> stay (a loading view covers the screen)
 * `segments` is the current route split into parts, e.g. ['(tabs)', 'account'].
 */
export function redirectTarget(status: AuthStatus, segments: readonly string[]): string | null {
  if (status === 'loading') return null;

  const inAuthGroup = segments[0] === '(auth)';

  if (status === 'signedOut') return inAuthGroup ? null : LOGIN_ROUTE;

  const atRoot = segments.length === 0 || segments[0] === 'index';
  return inAuthGroup || atRoot ? HOME_ROUTE : null;
}
