import type { PublicRecipeDTO } from '../../../api/types';
import { appendPage, hasMore, joinPages, PAGE_SIZE } from '../feed';

const recipes = (...ids: string[]) => ids.map((id) => ({ id }) as PublicRecipeDTO);
const page = (number: number, total: number, ...ids: string[]) => ({
  items: recipes(...ids),
  page: number,
  limit: PAGE_SIZE,
  total,
});

describe('joinPages', () => {
  it('keeps the order and drops a repeated recipe', () => {
    const feed = joinPages([page(1, 3, 'a', 'b'), page(2, 3, 'b', 'c')]);
    expect(feed.items.map((r) => r.id)).toEqual(['a', 'b', 'c']);
    expect(feed).toMatchObject({ pages: 2, total: 3 });
  });
});

describe('appendPage', () => {
  it('adds the next page and takes its total', () => {
    const feed = appendPage(joinPages([page(1, 21, 'a')]), page(2, 22, 'a', 'b'));
    expect(feed.items.map((r) => r.id)).toEqual(['a', 'b']);
    expect(feed).toMatchObject({ pages: 2, total: 22 });
  });
});

describe('hasMore', () => {
  it('is true only while the server has recipes beyond the loaded pages', () => {
    expect(hasMore(joinPages([page(1, PAGE_SIZE, 'a')]))).toBe(false);
    expect(hasMore(joinPages([page(1, PAGE_SIZE + 1, 'a')]))).toBe(true);
    expect(hasMore(joinPages([page(1, 0)]))).toBe(false);
  });
});
