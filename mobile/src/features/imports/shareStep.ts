import type { AuthStatus } from '../../auth/AuthContext';
import { redirectTarget } from '../../auth/routeGuard';

export type ShareStep = 'wait' | 'open' | 'discard';

type ShareState = {
  status: AuthStatus;
  hasShareIntent: boolean;
  /** The current route split into parts, e.g. ['(tabs)', 'account']. */
  segments: readonly string[];
  /** The user was on the import screen a moment ago. */
  wasOnImport: boolean;
  /** The import screen was already opened for this share. */
  alreadyOpened: boolean;
};

/**
 * What to do with a link another app shared with Cookette:
 * - open    -> show the import screen
 * - discard -> the user left the import screen (saved, cancelled or went back), so forget the share
 * - wait    -> nothing yet; while signed out the share is kept and continues after login
 */
export function shareStep(state: ShareState): ShareStep {
  const { status, hasShareIntent, segments, wasOnImport, alreadyOpened } = state;

  if (status !== 'signedIn' || !hasShareIntent) return 'wait';
  if (segments[0] === 'import') return 'wait';
  if (wasOnImport) return 'discard';
  // The route guard is about to replace this screen (login or app root -> My Recipes).
  // Opening the import screen now would let that redirect overwrite it.
  if (redirectTarget(status, segments) !== null) return 'wait';
  return alreadyOpened ? 'wait' : 'open';
}
