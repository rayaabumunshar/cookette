import type { PageResult, PublicRecipeDTO } from '../../api/types';

export const PAGE_SIZE = 20;

export type Feed = {
  items: PublicRecipeDTO[];
  /** How many pages are on screen. */
  pages: number;
  /** How many published recipes the server has. */
  total: number;
};

/**
 * Joins pages into one list. A recipe published while you scroll pushes older ones onto the next page,
 * so the same recipe can arrive twice: it is kept once.
 */
export function joinPages(pages: PageResult<PublicRecipeDTO>[]): Feed {
  const seen = new Set<string>();
  const items: PublicRecipeDTO[] = [];
  for (const recipe of pages.flatMap((page) => page.items)) {
    if (seen.has(recipe.id)) continue;
    seen.add(recipe.id);
    items.push(recipe);
  }
  return { items, pages: pages.length, total: pages.at(-1)?.total ?? 0 };
}

export function appendPage(feed: Feed, next: PageResult<PublicRecipeDTO>): Feed {
  const joined = joinPages([{ ...next, items: feed.items }, next]);
  return { ...joined, pages: next.page };
}

export function hasMore(feed: Feed): boolean {
  return feed.pages * PAGE_SIZE < feed.total;
}
