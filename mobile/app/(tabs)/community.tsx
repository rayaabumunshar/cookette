import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorBanner,
  LoadingView,
  Screen,
  SearchBar,
} from '../../src/components';
import { hasMore } from '../../src/features/community/feed';
import { PostCard } from '../../src/features/community/PostCard';
import { useCommunityFeed } from '../../src/features/community/useCommunityFeed';
import { useDebounced } from '../../src/features/community/useDebounced';
import { loadErrorMessage } from '../../src/features/recipes/loadError';
import { colors, radius, spacing, typography } from '../../src/theme';

export default function CommunityScreen() {
  const router = useRouter();
  const [text, setText] = useState('');
  const query = useDebounced(text.trim(), 400);
  const { feed, feedQuery, searching, error, loadingMore, reload, loadMore } =
    useCommunityFeed(query);
  const [refreshing, setRefreshing] = useState(false);

  // Development only: how long from the last keystroke until the results are on screen (NFR-01).
  const typedAt = useRef<number | null>(null);
  const changeText = (next: string) => {
    typedAt.current = Date.now();
    setText(next);
  };
  useEffect(() => {
    if (!__DEV__ || !feed || !feedQuery || typedAt.current === null) return;
    if (feedQuery !== text.trim()) return;
    console.log(
      `[search] "${feedQuery}": ${feed.total} matches visible ${Date.now() - typedAt.current} ms after typing`,
    );
    typedAt.current = null;
  }, [feed, feedQuery, text]);

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const failure =
    error === null ? undefined : (
      <ErrorBanner message={loadErrorMessage(error)} onRetry={() => void reload()} />
    );

  return (
    <Screen padded={false}>
      <View style={styles.banner}>
        <View style={styles.bannerBubble} />
        <Text style={styles.title} accessibilityRole="header">
          Community
        </Text>
        <Text style={styles.subtitle}>Sweet ideas from other kitchens.</Text>
        <View style={styles.search}>
          <SearchBar
            value={text}
            onChangeText={changeText}
            placeholder="Search by name or ingredient"
          />
        </View>
      </View>

      {!feed ? (
        <View style={styles.waiting}>{failure ?? <LoadingView label="Loading recipes…" />}</View>
      ) : (
        <FlatList
          data={feed.items}
          keyExtractor={(recipe) => recipe.id}
          contentContainerStyle={feed.items.length === 0 ? styles.empty : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            searching ? (
              <ActivityIndicator
                color={colors.primary}
                style={styles.searching}
                accessibilityLabel="Searching"
              />
            ) : (
              failure
            )
          }
          ListEmptyComponent={
            feedQuery ? (
              <EmptyState
                icon="search"
                title="No matches"
                body={`No recipes match "${feedQuery}".`}
              />
            ) : (
              <EmptyState
                icon="people"
                title="Nothing here yet"
                body="No recipes yet — be the first to publish!"
              />
            )
          }
          ListFooterComponent={
            hasMore(feed) ? (
              <View style={styles.more}>
                <AppButton
                  title="Load more"
                  variant="secondary"
                  onPress={() => void loadMore()}
                  loading={loadingMore}
                />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <PostCard recipe={item} onPress={() => router.push(`/community/${item.id}`)} />
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    overflow: 'hidden',
  },
  bannerBubble: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    top: -56,
    right: -30,
    backgroundColor: colors.coral,
    opacity: 0.35,
  },
  title: { ...typography.title, color: colors.surface },
  subtitle: { ...typography.body, color: colors.surface },
  search: { marginTop: spacing.lg },
  searching: { marginBottom: spacing.lg },
  waiting: { flex: 1, padding: spacing.lg },
  list: { padding: spacing.lg },
  empty: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  more: { marginTop: spacing.sm },
});
