import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Stack } from 'expo-router';
import { ShareIntentProvider } from 'expo-share-intent';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '../src/auth/AuthContext';
import { ShareIntentGate } from '../src/features/imports/ShareIntentGate';

export default function RootLayout() {
  return (
    // ShareIntentProvider must be the outermost provider. It is disabled in Expo Go,
    // where the native share module is not available.
    <ShareIntentProvider
      options={{ disabled: Constants.executionEnvironment === ExecutionEnvironment.StoreClient }}
    >
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
        <ShareIntentGate />
      </AuthProvider>
    </ShareIntentProvider>
  );
}
