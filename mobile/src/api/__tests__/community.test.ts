import { apiRequest } from '../client';
import { getCommunityRecipe, listCommunity } from '../community';

jest.mock('../client');

beforeEach(() => jest.mocked(apiRequest).mockReset());

it('lists a page without sending the token', async () => {
  const page = { items: [], page: 2, limit: 20, total: 0 };
  jest.mocked(apiRequest).mockResolvedValue(page);

  await expect(listCommunity(2, 20)).resolves.toBe(page);
  expect(apiRequest).toHaveBeenCalledWith('/community/recipes?page=2&limit=20', { auth: false });
});

it('adds the search text, escaped', async () => {
  jest.mocked(apiRequest).mockResolvedValue({});

  await listCommunity(1, 20, 'mac & cheese');
  expect(apiRequest).toHaveBeenCalledWith(
    '/community/recipes?page=1&limit=20&q=mac%20%26%20cheese',
    { auth: false },
  );
});

it('gets one recipe, escaping the id', async () => {
  jest.mocked(apiRequest).mockResolvedValue({});

  await getCommunityRecipe('a/b');
  expect(apiRequest).toHaveBeenCalledWith('/community/recipes/a%2Fb', { auth: false });
});
