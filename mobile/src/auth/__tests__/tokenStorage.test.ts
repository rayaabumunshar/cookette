import * as SecureStore from 'expo-secure-store';

import { clearToken, getToken, setToken, TOKEN_KEY } from '../tokenStorage';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

describe('tokenStorage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses the key cookette.token', () => {
    expect(TOKEN_KEY).toBe('cookette.token');
  });

  it('reads the token from secure storage', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('tok');
    await expect(getToken()).resolves.toBe('tok');
    expect(SecureStore.getItemAsync).toHaveBeenCalledWith('cookette.token');
  });

  it('writes the token to secure storage', async () => {
    await setToken('tok');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('cookette.token', 'tok');
  });

  it('deletes the token from secure storage', async () => {
    await clearToken();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('cookette.token');
  });
});
