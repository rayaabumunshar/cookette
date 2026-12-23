import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppButton,
  Badge,
  ErrorBanner,
  LoadingView,
  Screen,
  Toast,
  badgeTone,
} from '../../../src/components';
import { takeFlash } from '../../../src/features/recipes/flash';
import { formatDate, ingredientCount, statusLabel } from '../../../src/features/recipes/format';
import { canRetry, loadErrorMessage } from '../../../src/features/recipes/loadError';
import { useRecipe } from '../../../src/features/recipes/useRecipe';
import { colors, radius, shadow, spacing, typography } from '../../../src/theme';

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { recipe, error, retry } = useRecipe(String(id));
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // Show the message left by the screen we are coming back from, for example "Changes saved".
  useFocusEffect(
    useCallback(() => {
      setToast(takeFlash());
    }, []),
  );

  if (error !== null) {
    return (
      <Screen>
        <ErrorBanner
          message={loadErrorMessage(error)}
          onRetry={canRetry(error) ? retry : undefined}
        />
      </Screen>
    );
  }
  if (!recipe) {
    return (
      <Screen>
        <LoadingView label="Loading recipe…" />
      </Screen>
    );
  }

  const added = formatDate(recipe.createdAt);

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <Badge label={statusLabel(recipe.status)} tone={badgeTone(recipe.status)} />
        <Text style={styles.title} accessibilityRole="header">
          {recipe.title}
        </Text>
        {added ? <Text style={styles.added}>Added {added}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          <Text style={styles.count}>{ingredientCount(recipe.ingredients.length)}</Text>
          {recipe.ingredients.map((ingredient, index) => (
            <View key={`${index}-${ingredient}`} style={styles.ingredientRow}>
              <View style={styles.bullet} />
              <Text style={styles.ingredient}>{ingredient}</Text>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Text style={styles.instructions}>{recipe.instructions}</Text>
        </View>

        <View style={styles.actions}>
          <AppButton
            title="Edit recipe"
            variant="secondary"
            onPress={() => router.push(`/recipes/${recipe.id}/edit`)}
          />
        </View>
      </Screen>
      {toast ? <Toast message={toast} onDone={hideToast} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { marginTop: spacing.xl, marginBottom: spacing.xl },
  title: { ...typography.title, color: colors.text, marginTop: spacing.md },
  added: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginTop: spacing.xl,
    ...shadow,
  },
  sectionTitle: { ...typography.heading, color: colors.primaryPressed },
  count: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.md },
  ingredientRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingVertical: spacing.xs + 1 },
  bullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.coral, marginTop: 8 },
  ingredient: { ...typography.body, color: colors.text, flex: 1 },
  instructions: { ...typography.body, color: colors.text, marginTop: spacing.md },
});
