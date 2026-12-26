import { getToken } from '../auth/tokenStorage';
import { API_BASE_URL } from '../config';
import type { ApiErrorBody, ApiSuccess } from './types';

export const NETWORK_ERROR_MESSAGE = "Can't reach Cookette. Check your connection.";
const UNKNOWN_ERROR_MESSAGE = 'Something went wrong. Please try again.';
/** How long we wait for the server before giving up and showing the "can't reach" message. */
export const REQUEST_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { path: string; message: string }[],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Send the Bearer token. Default true. Login and register pass false. */
  auth?: boolean;
};

let unauthorizedHandler: (() => void) | null = null;

/** AuthContext registers a handler that signs the user out locally when the server answers 401. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  // Without a time limit a server that never answers would keep the app on its loading screen forever.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE);
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    // A 401 on a request that carried a token means the session is gone: sign out locally.
    // (Login/register use auth:false, so a wrong password never triggers this.)
    if (response.status === 401 && auth) unauthorizedHandler?.();

    const error = (payload as Partial<ApiErrorBody> | null)?.error;
    if (error && typeof error.code === 'string') {
      throw new ApiError(
        response.status,
        error.code,
        error.message ?? UNKNOWN_ERROR_MESSAGE,
        error.details,
      );
    }
    throw new ApiError(response.status, 'UNKNOWN_ERROR', UNKNOWN_ERROR_MESSAGE);
  }

  if (payload === null || typeof payload !== 'object' || !('data' in payload)) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', UNKNOWN_ERROR_MESSAGE);
  }
  return (payload as ApiSuccess<T>).data;
}
