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
import { deleteRecipe, publishRecipe } from '../../../src/api/recipes';
import { setFlash, takeFlash } from '../../../src/features/recipes/flash';
import { formatDate, statusLabel } from '../../../src/features/recipes/format';
import { canRetry, loadErrorMessage } from '../../../src/features/recipes/loadError';
import { PublishSheet } from '../../../src/features/recipes/PublishSheet';
import { RecipeSections } from '../../../src/features/recipes/RecipeSections';
import { useRecipe } from '../../../src/features/recipes/useRecipe';
import { colors, radius, spacing, typography } from '../../../src/theme';

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { recipe, setRecipe, error, retry } = useRecipe(String(id));
  const [sharing, setSharing] = useState(false);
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
  const published = recipe.status === 'PUBLISHED';

  const publish = async (story: string) => {
    setRecipe(await publishRecipe(recipe.id, story));
    setSharing(false);
    setToast('Shared with the community');
  };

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
    const message = published
      ? "It will also leave the community and other people's Saved. This can't be undone."
      : "This can't be undone.";
    Alert.alert('Delete this recipe?', message, [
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

        {recipe.caption ? (
          <View style={styles.story}>
            <Text style={styles.storyLabel}>Your story</Text>
            <Text style={styles.storyText}>{recipe.caption}</Text>
          </View>
        ) : null}

        <RecipeSections ingredients={recipe.ingredients} instructions={recipe.instructions} />

        <View style={styles.actions}>
          {deleteError ? <ErrorBanner message={deleteError} /> : null}
          {published ? null : (
            <AppButton title="Publish to community" onPress={() => setSharing(true)} />
          )}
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
      <PublishSheet visible={sharing} onClose={() => setSharing(false)} onPublish={publish} />
      {toast ? <Toast message={toast} onDone={hideToast} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  actions: { marginTop: spacing.xl, marginBottom: spacing.xl, gap: spacing.md },
  title: { ...typography.title, color: colors.text, marginTop: spacing.md },
  added: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  story: {
    backgroundColor: colors.blush,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  storyLabel: { ...typography.label, color: colors.primaryPressed, marginBottom: spacing.xs },
  storyText: { ...typography.body, color: colors.text },
});
