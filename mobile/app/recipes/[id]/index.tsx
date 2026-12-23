import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import {
  AppButton,
  Badge,
  ErrorBanner,
  LoadingView,
  Screen,
  Toast,
  badgeTone,
} from '../../../src/components';
import { deleteRecipe } from '../../../src/api/recipes';
import { setFlash, takeFlash } from '../../../src/features/recipes/flash';
import { formatDate, statusLabel } from '../../../src/features/recipes/format';
import { canRetry, loadErrorMessage } from '../../../src/features/recipes/loadError';
import { RecipeSections } from '../../../src/features/recipes/RecipeSections';
import { useRecipe } from '../../../src/features/recipes/useRecipe';
import { colors, spacing, typography } from '../../../src/theme';

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { recipe, error, retry } = useRecipe(String(id));
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteRecipe(recipe.id);
      setFlash('Recipe deleted');
      router.dismissTo('/(tabs)/my-recipes');
    } catch (e) {
      setDeleteError(loadErrorMessage(e));
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    Alert.alert('Delete this recipe?', "This can't be undone.", [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void remove() },
    ]);
  };

  return (
    <View style={styles.fill}>
      <Screen scroll>
        <Badge label={statusLabel(recipe.status)} tone={badgeTone(recipe.status)} />
        <Text style={styles.title} accessibilityRole="header">
          {recipe.title}
        </Text>
        {added ? <Text style={styles.added}>Added {added}</Text> : null}

        <RecipeSections ingredients={recipe.ingredients} instructions={recipe.instructions} />

        <View style={styles.actions}>
          {deleteError ? <ErrorBanner message={deleteError} /> : null}
          <AppButton
            title="Edit recipe"
            variant="secondary"
            onPress={() => router.push(`/recipes/${recipe.id}/edit`)}
          />
          <AppButton
            title="Delete recipe"
            variant="danger"
            onPress={confirmDelete}
            loading={deleting}
          />
        </View>
      </Screen>
      {toast ? <Toast message={toast} onDone={hideToast} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { marginTop: spacing.xl, marginBottom: spacing.xl, gap: spacing.md },
  title: { ...typography.title, color: colors.text, marginTop: spacing.md },
  added: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
});
