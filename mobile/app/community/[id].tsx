import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getCommunityRecipe } from '../../src/api/community';
import type { PublicRecipeDTO } from '../../src/api/types';
import { ErrorBanner, LoadingView, Screen } from '../../src/components';
import { Avatar } from '../../src/features/community/Avatar';
import { RecipeCover } from '../../src/features/community/RecipeCover';
import { formatDate } from '../../src/features/recipes/format';
import { canRetry, loadErrorMessage } from '../../src/features/recipes/loadError';
import { RecipeSections } from '../../src/features/recipes/RecipeSections';
import { SaveRecipeButton } from '../../src/features/saved/SaveRecipeButton';
import { colors, spacing, typography } from '../../src/theme';

export default function CommunityRecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [recipe, setRecipe] = useState<PublicRecipeDTO | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    try {
      setRecipe(await getCommunityRecipe(String(id)));
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, [id]);

  // Loads again when you come back, so a recipe that was removed meanwhile says so.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (error !== null) {
    const retry = () => {
      setError(null);
      void load();
    };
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

  const published = formatDate(recipe.publishedAt ?? '');

  return (
    <Screen scroll>
      <View style={styles.author}>
        <Avatar name={recipe.ownerName} />
        <View style={styles.authorText}>
          <Text style={styles.name}>by {recipe.ownerName}</Text>
          {published ? <Text style={styles.date}>Published {published}</Text> : null}
        </View>
      </View>
      {recipe.caption ? <Text style={styles.caption}>{recipe.caption}</Text> : null}
      <RecipeCover id={recipe.id} title={recipe.title} />

      <SaveRecipeButton recipeId={recipe.id} ownerId={recipe.ownerId} />

      <RecipeSections ingredients={recipe.ingredients} instructions={recipe.instructions} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  author: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  authorText: { flex: 1 },
  name: { ...typography.label, fontSize: 16, color: colors.text },
  date: { ...typography.caption, color: colors.textMuted },
  caption: { ...typography.body, color: colors.text, marginBottom: spacing.lg },
});
