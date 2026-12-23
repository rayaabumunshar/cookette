import request from 'supertest';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, getContainer, registerAndLogin } from '../helpers/test-app';

// DELETE /api/v1/recipes/:id through the real app (in-memory repositories).
const recipe = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

async function setup() {
  const app = buildTestApp(createInMemoryRepositories());
  const owner = await registerAndLogin(app);
  const res = await request(app).post('/api/v1/recipes').set(bearer(owner.token)).send(recipe);
  const id = res.body.data.id as string;
  const remove = (token: string, target = id) =>
    request(app).delete(`/api/v1/recipes/${target}`).set(bearer(token));
  const read = () => request(app).get(`/api/v1/recipes/${id}`).set(bearer(owner.token));
  return { app, owner, id, remove, read };
}

describe('DELETE /api/v1/recipes/:id', () => {
  it('204 with no body, then the recipe is gone', async () => {
    const { app, owner, remove, read } = await setup();

    const res = await remove(owner.token);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect((await read()).status).toBe(404);
    const list = await request(app).get('/api/v1/recipes').set(bearer(owner.token));
    expect(list.body.data.items).toEqual([]);
  });

  it('404 when it is deleted a second time', async () => {
    const { owner, remove } = await setup();
    await remove(owner.token);

    const again = await remove(owner.token);

    expect(again.status).toBe(404);
    expect(again.body.error.code).toBe('NOT_FOUND');
  });

  it('401 without a token, and the recipe stays', async () => {
    const { app, id, read } = await setup();
    const res = await request(app).delete(`/api/v1/recipes/${id}`);
    expect(res.status).toBe(401);
    expect((await read()).status).toBe(200);
  });

  it('403 for another user, and the recipe stays', async () => {
    const { app, remove, read } = await setup();
    const other = await registerAndLogin(app);

    const res = await remove(other.token);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect((await read()).status).toBe(200);
  });

  it.each([['c'.repeat(24)], ['not-an-id']])('404 for the id %s', async (target) => {
    const { owner, remove } = await setup();
    expect((await remove(owner.token, target)).status).toBe(404);
  });

  it('removes a published recipe from the Saved collection of other users', async () => {
    const { app, owner, id, remove } = await setup();
    const fan = await registerAndLogin(app);
    const { repos } = getContainer(app);
    await repos.recipes.markPublished(id, new Date());
    // The saved-recipes endpoints are Sarah's and still answer 501, so save through the repository.
    await repos.saved.save(fan.user.id, id);
    expect(await repos.saved.findByUser(fan.user.id)).toHaveLength(1);

    expect((await remove(owner.token)).status).toBe(204);

    expect(await repos.saved.findByUser(fan.user.id)).toEqual([]);
    expect(await repos.published.findPublishedById(id)).toBeNull();
  });
});
