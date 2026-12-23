import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { AppButton, EmptyState, ErrorBanner, LoadingView, Screen } from '../../src/components';
import { hasMore } from '../../src/features/community/feed';
import { PostCard } from '../../src/features/community/PostCard';
import { useCommunityFeed } from '../../src/features/community/useCommunityFeed';
import { loadErrorMessage } from '../../src/features/recipes/loadError';
import { colors, radius, spacing, typography } from '../../src/theme';

export default function CommunityScreen() {
  const router = useRouter();
  const { feed, error, loadingMore, reload, loadMore } = useCommunityFeed();
  const [refreshing, setRefreshing] = useState(false);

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
          ListHeaderComponent={failure}
          ListEmptyComponent={
            <EmptyState
              icon="people"
              title="Nothing here yet"
              body="No recipes yet — be the first to publish!"
            />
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
  waiting: { flex: 1, padding: spacing.lg },
  list: { padding: spacing.lg },
  empty: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  more: { marginTop: spacing.sm },
});
