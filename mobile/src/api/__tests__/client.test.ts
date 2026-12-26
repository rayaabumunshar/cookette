import { getToken } from '../../auth/tokenStorage';
import { API_BASE_URL } from '../../config';
import { ApiError, REQUEST_TIMEOUT_MS, apiRequest, setUnauthorizedHandler } from '../client';

jest.mock('../../auth/tokenStorage', () => ({ getToken: jest.fn() }));

const getTokenMock = getToken as jest.MockedFunction<typeof getToken>;
const fetchMock = jest.fn();

function reply(status: number, body?: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => {
      if (body === undefined) throw new Error('no body');
      return body;
    },
  } as unknown as Response;
}

// Runs a request that is expected to fail and returns the ApiError it threw.
async function failure(request: Promise<unknown>): Promise<ApiError> {
  try {
    await request;
  } catch (error) {
    return error as ApiError;
  }
  throw new Error('Expected the request to fail');
}

beforeEach(() => {
  fetchMock.mockReset();
  getTokenMock.mockReset();
  getTokenMock.mockResolvedValue(null);
  setUnauthorizedHandler(null);
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

describe('apiRequest', () => {
  it('prefixes the base URL and uses GET by default', async () => {
    fetchMock.mockResolvedValue(reply(200, { data: { ok: true } }));
    await apiRequest('/auth/me');
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE_URL}/auth/me`,
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('adds the Bearer header when a token is stored', async () => {
    getTokenMock.mockResolvedValue('abc.def.ghi');
    fetchMock.mockResolvedValue(reply(200, { data: {} }));
    await apiRequest('/auth/me');
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers.Authorization).toBe('Bearer abc.def.ghi');
  });

  it('does not send the token when auth is false', async () => {
    getTokenMock.mockResolvedValue('abc.def.ghi');
    fetchMock.mockResolvedValue(reply(200, { data: {} }));
    await apiRequest('/auth/login', { method: 'POST', body: { email: 'a@b.co' }, auth: false });
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('sends a JSON body with a content type', async () => {
    fetchMock.mockResolvedValue(reply(201, { data: {} }));
    await apiRequest('/recipes', { method: 'POST', body: { title: 'Soup' } });
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ title: 'Soup' }));
  });

  it('returns the data field of a successful response', async () => {
    fetchMock.mockResolvedValue(reply(200, { data: { id: '1', title: 'Soup' } }));
    await expect(apiRequest('/recipes/1')).resolves.toEqual({ id: '1', title: 'Soup' });
  });

  it('returns undefined for 204 No Content', async () => {
    fetchMock.mockResolvedValue(reply(204));
    await expect(apiRequest('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('throws ApiError with status, code, message and details from an error body', async () => {
    const details = [{ path: 'email', message: 'Enter a valid email address.' }];
    fetchMock.mockResolvedValue(
      reply(400, { error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details } }),
    );

    const error = await failure(apiRequest('/auth/register', { method: 'POST', auth: false }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Invalid input');
    expect(error.details).toEqual(details);
  });

  it('throws a generic ApiError when the error body is not the expected shape', async () => {
    fetchMock.mockResolvedValue(reply(500));
    const error = await failure(apiRequest('/recipes'));
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(500);
    expect(error.code).toBe('UNKNOWN_ERROR');
  });

  it('turns a network failure into status 0 NETWORK_ERROR with the friendly message', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    const error = await failure(apiRequest('/recipes'));
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.message).toBe("Can't reach Cookette. Check your connection.");
  });

  it('gives up with NETWORK_ERROR when the server never answers', async () => {
    jest.useFakeTimers();
    try {
      // A fetch that only ends when the request is aborted, like a server that never replies.
      fetchMock.mockImplementation(
        (_url: string, init: { signal: AbortSignal }) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => reject(new Error('aborted')));
          }),
      );
      const pending = failure(apiRequest('/auth/me'));
      await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
      const error = await pending;
      expect(error.status).toBe(0);
      expect(error.code).toBe('NETWORK_ERROR');
    } finally {
      jest.useRealTimers();
    }
  });

  it('calls the unauthorized handler on 401 and still throws', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(
      reply(401, { error: { code: 'UNAUTHENTICATED', message: 'Please log in.' } }),
    );

    const error = await failure(apiRequest('/recipes'));

    expect(handler).toHaveBeenCalledTimes(1);
    expect(error.code).toBe('UNAUTHENTICATED');
  });

  it('does not sign out on a 401 from login or register (auth: false)', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(
      reply(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Wrong email or password.' } }),
    );

    const error = await failure(
      apiRequest('/auth/login', { method: 'POST', body: {}, auth: false }),
    );

    expect(handler).not.toHaveBeenCalled();
    expect(error.code).toBe('INVALID_CREDENTIALS');
  });

  it('does not call the handler for other errors such as 403', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(reply(403, { error: { code: 'FORBIDDEN', message: 'No.' } }));
    await apiRequest('/recipes/1').catch(() => undefined);
    expect(handler).not.toHaveBeenCalled();
  });
});
