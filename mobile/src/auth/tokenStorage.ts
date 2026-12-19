import * as SecureStore from 'expo-secure-store';

// The JWT lives in the device's secure storage (Keystore on Android), never in AsyncStorage.
export const TOKEN_KEY = 'cookette.token';

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
