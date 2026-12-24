import { listAdminRecipes, removeRecipeAsAdmin } from '../admin';
import { apiRequest } from '../client';

jest.mock('../client');

beforeEach(() => jest.mocked(apiRequest).mockReset());

it('lists with the token (no auth: false), escaping the search text', async () => {
  await listAdminRecipes(2, 20, 'mac & cheese');
  expect(apiRequest).toHaveBeenCalledWith('/admin/recipes?page=2&limit=20&q=mac%20%26%20cheese');
});

it('deletes by escaped id', async () => {
  await removeRecipeAsAdmin('a/b');
  expect(apiRequest).toHaveBeenCalledWith('/admin/recipes/a%2Fb', { method: 'DELETE' });
});
