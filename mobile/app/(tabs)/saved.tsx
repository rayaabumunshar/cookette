import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text } from 'react-native';

import { listSaved } from '../../src/api/saved';
import type { SavedRecipeDTO } from '../../src/api/types';
import { EmptyState, ErrorBanner, LoadingView, Screen } from '../../src/components';
import { canRetry, loadErrorMessage } from '../../src/features/recipes/loadError';
import { SavedRecipeRow } from '../../src/features/saved/SavedRecipeRow';
import { tryRemove, withoutSaved, withSaved } from '../../src/features/saved/saveStatus';
import { colors, spacing, typography } from '../../src/theme';

export default function SavedScreen() {
  const router = useRouter();
  const [saved, setSaved] = useState<SavedRecipeDTO[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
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

  // The recipe leaves the list at once and comes back if the server could not remove it.
  const remove = async (item: SavedRecipeDTO) => {
    setRemoveError(null);
    setSaved((list) => list && withoutSaved(list, item));
    const message = await tryRemove(item.recipe.id);
    // Applied again on success, in case a reload that started earlier brought the recipe back.
    setSaved((list) => list && (message === null ? withoutSaved : withSaved)(list, item));
    setRemoveError(message);
  };

  const confirmRemove = (item: SavedRecipeDTO) => {
    Alert.alert('Remove from Saved?', `"${item.recipe.title}" will stay in the community.`, [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void remove(item) },
    ]);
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
          ListHeaderComponent={
            <>
              {failure}
              {removeError ? <ErrorBanner message={removeError} /> : null}
            </>
          }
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
            <SavedRecipeRow
              saved={item}
              onOpen={() => router.push(`/community/${item.recipe.id}`)}
              onRemove={() => confirmRemove(item)}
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
