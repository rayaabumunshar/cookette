import { logout, me } from '../../api/auth';
import { ApiError } from '../../api/client';
import type { AuthResult, UserDTO } from '../../api/types';
import { endSession, restoreSession, startSession } from '../session';
import { clearToken, getToken, setToken } from '../tokenStorage';

jest.mock('../tokenStorage', () => ({
  getToken: jest.fn(),
  setToken: jest.fn(),
  clearToken: jest.fn(),
}));
jest.mock('../../api/auth', () => ({ me: jest.fn(), logout: jest.fn() }));

const user: UserDTO = {
  id: 'u1',
  displayName: 'Raya',
  email: 'raya@example.com',
  role: 'USER',
  createdAt: '2026-12-19T10:00:00.000Z',
};

beforeEach(() => jest.clearAllMocks());

describe('restoreSession (app start)', () => {
  it('returns the user when the stored token is valid', async () => {
    (getToken as jest.Mock).mockResolvedValue('tok');
    (me as jest.Mock).mockResolvedValue(user);

    await expect(restoreSession()).resolves.toEqual(user);
    expect(clearToken).not.toHaveBeenCalled();
  });

  it('is signed out without calling the server when there is no token', async () => {
    (getToken as jest.Mock).mockResolvedValue(null);

    await expect(restoreSession()).resolves.toBeNull();
    expect(me).not.toHaveBeenCalled();
  });

  it('clears the token and is signed out when the token is expired or revoked (401)', async () => {
    (getToken as jest.Mock).mockResolvedValue('old');
    (me as jest.Mock).mockRejectedValue(new ApiError(401, 'UNAUTHENTICATED', 'Please log in.'));

    await expect(restoreSession()).resolves.toBeNull();
    expect(clearToken).toHaveBeenCalledTimes(1);
  });

  it('keeps the token when the server cannot be reached', async () => {
    (getToken as jest.Mock).mockResolvedValue('tok');
    (me as jest.Mock).mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'offline'));

    await expect(restoreSession()).resolves.toBeNull();
    expect(clearToken).not.toHaveBeenCalled();
  });
});

describe('startSession (login / register)', () => {
  it('stores the token and returns the user', async () => {
    const result: AuthResult = { user, token: 'new-token', expiresAt: '2026-12-26T10:00:00.000Z' };

    await expect(startSession(result)).resolves.toEqual(user);
    expect(setToken).toHaveBeenCalledWith('new-token');
  });
});

describe('endSession (logout)', () => {
  it('calls the server and deletes the local token', async () => {
    (logout as jest.Mock).mockResolvedValue(undefined);

    await endSession();

    expect(logout).toHaveBeenCalledTimes(1);
    expect(clearToken).toHaveBeenCalledTimes(1);
  });

  it('still deletes the local token when the server call fails', async () => {
    (logout as jest.Mock).mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'offline'));

    await expect(endSession()).resolves.toBeUndefined();
    expect(clearToken).toHaveBeenCalledTimes(1);
  });
});
