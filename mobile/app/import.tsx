import { Stack, useRouter } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton, Screen } from '../src/components';
import { colors, spacing, typography } from '../src/theme';

/** Shows what the other app shared. Saving it is COOK-26. */
export default function ImportScreen() {
  const { shareIntent } = useShareIntentContext();
  const router = useRouter();

  return (
    <Screen scroll>
      <Stack.Screen options={{ title: 'Import link' }} />
      <Text style={styles.label}>Link</Text>
      <Text style={styles.value} selectable>
        {shareIntent.webUrl ?? 'None'}
      </Text>
      <Text style={styles.label}>Shared text</Text>
      <Text style={styles.value} selectable>
        {shareIntent.text ?? 'None'}
      </Text>
      <View style={styles.action}>
        {/* Leaving this screen makes ShareIntentGate forget the share. */}
        <AppButton
          title="Cancel"
          variant="secondary"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/my-recipes'))}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { ...typography.label, color: colors.textMuted },
  value: { ...typography.body, color: colors.text, marginBottom: spacing.lg },
  action: { marginTop: spacing.sm },
});
