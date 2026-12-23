import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useFonts } from 'expo-font';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { ShareIntentProvider } from 'expo-share-intent';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { LoadingView } from '../src/components';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { redirectTarget } from '../src/auth/routeGuard';
import { ShareIntentGate } from '../src/features/imports/ShareIntentGate';
import { colors, fonts } from '../src/theme';

/** Navigation + route guard: signed-out users only see the (auth) screens, signed-in users never do. */
function RootNavigator() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  // Heading font and icon font. If loading fails the app still works with the system font.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display]: DMSerifDisplay_400Regular,
    ...Ionicons.font,
  });
  const ready = status !== 'loading' && (fontsLoaded || fontError !== null);

  // Wait until the navigator exists before redirecting.
  const target = navigationState?.key ? redirectTarget(status, segments) : null;

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
          headerTintColor: colors.primaryPressed,
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 22 },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recipes/new" options={{ title: 'New recipe' }} />
        <Stack.Screen name="recipes/[id]/index" options={{ title: 'Recipe' }} />
        <Stack.Screen name="recipes/[id]/edit" options={{ title: 'Edit recipe' }} />
        <Stack.Screen name="community/[id]" options={{ title: 'Community recipe' }} />
      </Stack>
      <ShareIntentGate />
      {/* Covers the screens until we know whether a valid session exists (and the fonts are in),
          so nothing private or half-styled flashes. */}
      {ready ? null : (
        <View style={styles.cover}>
          <LoadingView />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    // ShareIntentProvider must be the outermost provider. It is disabled in Expo Go,
    // where the native share module is not available.
    <ShareIntentProvider
      options={{ disabled: Constants.executionEnvironment === ExecutionEnvironment.StoreClient }}
    >
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ShareIntentProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  cover: { ...StyleSheet.absoluteFill, backgroundColor: colors.background },
});
