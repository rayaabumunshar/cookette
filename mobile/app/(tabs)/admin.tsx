import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';

import { listAdminRecipes, removeRecipeAsAdmin } from '../../src/api/admin';
import type { PublicRecipeDTO } from '../../src/api/types';
import { useAuth } from '../../src/auth/AuthContext';
import {
  AppButton,
  EmptyState,
  ErrorBanner,
  LoadingView,
  RecipeCard,
  Screen,
  SearchBar,
  Toast,
} from '../../src/components';
import { hasMore } from '../../src/features/community/feed';
import { useCommunityFeed } from '../../src/features/community/useCommunityFeed';
import { useDebounced } from '../../src/features/community/useDebounced';
import { loadErrorMessage } from '../../src/features/recipes/loadError';
import { colors, spacing, typography } from '../../src/theme';

export default function AdminScreen() {
  const { user } = useAuth();
  // The tab is already hidden for regular users; this covers a direct link. The server enforces it too.
  if (user?.role !== 'ADMIN') {
    return (
      <Screen>
        <EmptyState title="Not authorized" body="This screen is for administrators." />
      </Screen>
    );
  }
  return <Moderation />;
}

function Moderation() {
  const router = useRouter();
  const [text, setText] = useState('');
  const query = useDebounced(text.trim(), 400);
  const { feed, feedQuery, error, loadingMore, reload, loadMore } = useCommunityFeed(
    query,
    listAdminRecipes,
  );
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const remove = async (id: string) => {
    setRemoving(id);
    setRemoveError(null);
    try {
      await removeRecipeAsAdmin(id);
      setToast('Recipe removed');
    } catch (e) {
      setRemoveError(loadErrorMessage(e));
    }
    await reload(); // also after a failure: someone else may have removed it already
    setRemoving(null);
  };

  const confirmRemove = (recipe: PublicRecipeDTO) =>
    Alert.alert(recipe.title, "Remove this recipe for everyone? This can't be undone.", [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void remove(recipe.id) },
    ]);

  const failure =
    error === null ? undefined : (
      <ErrorBanner message={loadErrorMessage(error)} onRetry={() => void reload()} />
    );

  return (
    <View style={styles.fill}>
      <Screen>
        <Text style={styles.title} accessibilityRole="header">
          Moderate
        </Text>
        <SearchBar value={text} onChangeText={setText} placeholder="Search by name or ingredient" />
        <View style={styles.messages}>
          {removeError ? <ErrorBanner message={removeError} /> : null}
          {failure}
        </View>

        {!feed ? (
          error === null ? (
            <LoadingView label="Loading recipes…" />
          ) : null
        ) : (
          <FlatList
            data={feed.items}
            keyExtractor={(recipe) => recipe.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <View style={styles.row}>
                <RecipeCard
                  title={item.title}
                  subtitle={`by ${item.ownerName}`}
                  onPress={() => router.push(`/community/${item.id}`)}
                />
                <AppButton
                  title="Remove"
                  variant="danger"
                  accessibilityLabel={`Remove ${item.title}`}
                  loading={removing === item.id}
                  disabled={removing !== null}
                  onPress={() => confirmRemove(item)}
                />
              </View>
            )}
            ListEmptyComponent={
              <EmptyState title={feedQuery ? 'No matches' : 'No published recipes'} />
            }
            ListFooterComponent={
              hasMore(feed) ? (
                <AppButton
                  title="Load more"
                  variant="secondary"
                  loading={loadingMore}
                  onPress={() => void loadMore()}
                />
              ) : undefined
            }
          />
        )}
      </Screen>
      {toast ? <Toast message={toast} onDone={hideToast} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.lg },
  messages: { marginTop: spacing.lg },
  row: { marginBottom: spacing.lg },
});
