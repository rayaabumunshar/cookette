import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text } from 'react-native';

import { listSaved } from '../../src/api/saved';
import type { SavedRecipeDTO } from '../../src/api/types';
import { EmptyState, ErrorBanner, LoadingView, RecipeCard, Screen } from '../../src/components';
import { canRetry, loadErrorMessage } from '../../src/features/recipes/loadError';
import { savedMeta } from '../../src/features/saved/format';
import { colors, spacing, typography } from '../../src/theme';

export default function SavedScreen() {
  const router = useRouter();
  const [saved, setSaved] = useState<SavedRecipeDTO[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setSaved(await listSaved());
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);

  // Reload every time the tab comes into view, so a recipe you just saved is already in the list.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const failure =
    error === null ? undefined : (
      <ErrorBanner
        message={loadErrorMessage(error)}
        onRetry={canRetry(error) ? () => void load() : undefined}
      />
    );

  return (
    <Screen>
      <Text style={styles.title} accessibilityRole="header">
        Saved
      </Text>

      {saved === null ? (
        (failure ?? <LoadingView label="Loading your saved recipes…" />)
      ) : (
        <FlatList
          data={saved}
          keyExtractor={(item) => item.id}
          contentContainerStyle={saved.length === 0 ? styles.emptyContent : styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={failure}
          ListEmptyComponent={
            <EmptyState
              icon="bookmark"
              title="Nothing saved yet"
              body="Explore the Community feed and save the recipes you like."
              actionLabel="Explore Community"
              onAction={() => router.push('/community')}
            />
          }
          renderItem={({ item }) => (
            <RecipeCard
              title={item.recipe.title}
              subtitle={`by ${item.recipe.ownerName}`}
              meta={savedMeta(item)}
              onPress={() => router.push(`/community/${item.recipe.id}`)}
            />
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.title, color: colors.text, marginBottom: spacing.lg },
  listContent: { paddingBottom: spacing.xl },
  emptyContent: { flexGrow: 1, justifyContent: 'center' },
});
