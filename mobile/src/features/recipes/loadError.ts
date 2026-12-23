import { ApiError } from '../../api/client';

const FALLBACK = 'Something went wrong. Please try again.';

/** A friendly sentence for a failed load: the server's own words for API errors (including "can't reach"). */
export function loadErrorMessage(error: unknown): string {
  return error instanceof ApiError && error.message ? error.message : FALLBACK;
}

/** True when trying again could help: the network was down or the server had a hiccup. */
export function canRetry(error: unknown): boolean {
  return !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
}
