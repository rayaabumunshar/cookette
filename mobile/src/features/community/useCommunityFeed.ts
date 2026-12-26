import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { listCommunity } from '../../api/community';
import { appendPage, joinPages, PAGE_SIZE, type Feed } from './feed';

/**
 * The community feed for a search text ('' = everything): loads pages, reloads when you come back to
 * it, and keeps your place. `list` lets the admin screen load through the admin endpoint.
 */
export function useCommunityFeed(query: string, list = listCommunity) {
  // Each answer remembers which search it belongs to, so the screen never mislabels old results.
  const [result, setResult] = useState<{ query: string; feed: Feed } | null>(null);
  const [failure, setFailure] = useState<{ query: string; error: unknown } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const loaded = useRef({ query, pages: 1 });
  // Only the newest request may change the screen; a slow older answer is ignored.
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = (latest.current += 1);
    // A new search starts again from the first page.
    if (loaded.current.query !== query) loaded.current = { query, pages: 1 };
    try {
      const numbers = Array.from({ length: loaded.current.pages }, (_, index) => index + 1);
      const pages = await Promise.all(numbers.map((page) => list(page, PAGE_SIZE, query)));
      if (request !== latest.current) return;
      setResult({ query, feed: joinPages(pages) });
      setFailure(null);
    } catch (error) {
      if (request === latest.current) setFailure({ query, error });
    } finally {
      if (request === latest.current) setLoadingMore(false);
    }
  }, [query, list]);

  // Runs when the screen comes into view, and again whenever the search text changes.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const loadMore = async () => {
    if (!result || result.query !== query || loadingMore) return;
    const request = (latest.current += 1);
    setLoadingMore(true);
    try {
      const next = await list(result.feed.pages + 1, PAGE_SIZE, query);
      if (request !== latest.current) return;
      loaded.current = { query, pages: next.page };
      setResult({ query, feed: appendPage(result.feed, next) });
      setFailure(null);
    } catch (error) {
      if (request === latest.current) setFailure({ query, error });
    } finally {
      if (request === latest.current) setLoadingMore(false);
    }
  };

  const error = failure?.query === query ? failure.error : null;
  return {
    feed: result?.feed ?? null,
    /** The search the feed on screen answers (it lags behind `query` while loading). */
    feedQuery: result?.query ?? query,
    searching: result !== null && result.query !== query && error === null,
    error,
    loadingMore,
    reload,
    loadMore,
  };
}
