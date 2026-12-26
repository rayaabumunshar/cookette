import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { listRecipes } from '../../src/api/recipes';
import type { RecipeDTO } from '../../src/api/types';
import {
  EmptyState,
  ErrorBanner,
  LoadingView,
  RecipeCard,
  Screen,
  Toast,
  badgeTone,
} from '../../src/components';
import { takeFlash } from '../../src/features/recipes/flash';
import { recipeMeta, statusLabel } from '../../src/features/recipes/format';
import { canRetry, loadErrorMessage } from '../../src/features/recipes/loadError';
import { colors, radius, shadow, spacing, typography } from '../../src/theme';

export default function MyRecipesScreen() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<RecipeDTO[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      setRecipes(await listRecipes());
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);

  // Reload every time the tab comes into view, so a recipe you just saved is already in the list.
  useFocusEffect(
    useCallback(() => {
      setToast(takeFlash()); // for example "Recipe deleted"
      void load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const add = () => router.push('/recipes/new');
  const failed = error !== null;

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          My Recipes
        </Text>
        <Pressable
          onPress={add}
          accessibilityRole="button"
          accessibilityLabel="Add a recipe"
          style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
        >
          <Ionicons name="add" size={26} color={colors.surface} />
        </Pressable>
      </View>

      {recipes === null && !failed ? (
        <LoadingView label="Loading your recipes…" />
      ) : recipes === null ? (
        <ErrorBanner
          message={loadErrorMessage(error)}
          onRetry={canRetry(error) ? () => void load() : undefined}
        />
      ) : (
        <FlatList
          data={recipes}
          keyExtractor={(recipe) => recipe.id}
          contentContainerStyle={recipes.length === 0 ? styles.emptyContent : styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            failed ? (
              <ErrorBanner message={loadErrorMessage(error)} onRetry={() => void load()} />
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon="heart"
              title="Your recipe box"
              body="Add your first recipe and it will live here, private until you decide to share it."
              actionLabel="Add a recipe"
              onAction={add}
            />
          }
          renderItem={({ item }) => (
            <RecipeCard
              title={item.title}
              meta={recipeMeta(item)}
              badge={{ label: statusLabel(item.status), tone: badgeTone(item.status) }}
              onPress={() => router.push(`/recipes/${item.id}`)}
            />
          )}
        />
      )}
      {toast ? <Toast message={toast} onDone={hideToast} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  title: { ...typography.title, color: colors.text },
  add: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  addPressed: { backgroundColor: colors.primaryPressed },
  listContent: { paddingBottom: spacing.xl },
  emptyContent: { flexGrow: 1, justifyContent: 'center' },
});
