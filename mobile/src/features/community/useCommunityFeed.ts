import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { listCommunity } from '../../api/community';
import { appendPage, joinPages, PAGE_SIZE, type Feed } from './feed';

/** The community feed: loads pages, reloads when you come back to it, and keeps your place. */
export function useCommunityFeed() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const pages = useRef(1);
  // Only the newest request may change the screen; a slow older answer is ignored.
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = (latest.current += 1);
    try {
      const numbers = Array.from({ length: pages.current }, (_, index) => index + 1);
      const results = await Promise.all(numbers.map((page) => listCommunity(page, PAGE_SIZE)));
      if (request !== latest.current) return;
      setFeed(joinPages(results));
      setError(null);
    } catch (e) {
      if (request === latest.current) setError(e);
    } finally {
      if (request === latest.current) setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const loadMore = async () => {
    if (!feed || loadingMore) return;
    const request = (latest.current += 1);
    setLoadingMore(true);
    try {
      const next = await listCommunity(feed.pages + 1, PAGE_SIZE);
      if (request !== latest.current) return;
      pages.current = next.page;
      setFeed(appendPage(feed, next));
      setError(null);
    } catch (e) {
      if (request === latest.current) setError(e);
    } finally {
      if (request === latest.current) setLoadingMore(false);
    }
  };

  return { feed, error, loadingMore, reload, loadMore };
}
