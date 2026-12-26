import { Stack, useRouter } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { importLink } from '../src/api/imports';
import { ApiError } from '../src/api/client';
import { AppButton, Badge, ErrorBanner, Screen } from '../src/components';
import { ExpoShareIntentAdapter } from '../src/features/imports/ExpoShareIntentAdapter';
import { previewPlatform } from '../src/features/imports/platform';
import { colors, radius, shadow, spacing, typography } from '../src/theme';
import { describeApiError } from '../src/utils/apiErrors';

/** Confirm a link shared from another app, then save it to the user's collection. */
export default function ImportScreen() {
  const { hasShareIntent, shareIntent } = useShareIntentContext();
  const router = useRouter();

  // The share library forgets the share when the app goes to the background, so this screen keeps its
  // own copy: the user can look at another app and come back. A newer share replaces it.
  const [shared, setShared] = useState(shareIntent);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (hasShareIntent && shared !== shareIntent) {
    setShared(shareIntent);
    setError(null);
  }

  const link = new ExpoShareIntentAdapter(shared).getLink();

  // Leaving this screen, in any way, makes ShareIntentGate forget the share.
  const cancel = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/my-recipes'));

  const save = async (url: string) => {
    setError(null);
    setSaving(true);
    try {
      await importLink(url);
      Alert.alert('Saved to Cookette', 'You can find the link on your Links tab.');
      router.dismissTo('/(tabs)/links');
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 'LINK_ALREADY_IMPORTED') {
        Alert.alert('Already saved', failure.message);
        router.dismissTo('/(tabs)/links');
        return;
      }
      const { fields, banner } = describeApiError(failure, ['url']);
      setError(fields.url ?? banner);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Import link' }} />

      {error ? <ErrorBanner message={error} /> : null}

      {link ? (
        <>
          <View style={styles.card}>
            <Badge label={previewPlatform(link.url)} tone="neutral" />
            {link.title ? <Text style={styles.title}>{link.title}</Text> : null}
            <Text style={styles.url}>{link.url}</Text>
          </View>
          <AppButton
            title="Save to Cookette"
            onPress={() => void save(link.url)}
            loading={saving}
          />
        </>
      ) : (
        <ErrorBanner message="We couldn't find a link in what you shared." />
      )}

      <View style={styles.cancel}>
        <AppButton title="Cancel" variant="ghost" onPress={cancel} disabled={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
    ...shadow,
  },
  title: { ...typography.heading, color: colors.text },
  url: { ...typography.body, color: colors.text },
  cancel: { marginTop: spacing.sm },
});
