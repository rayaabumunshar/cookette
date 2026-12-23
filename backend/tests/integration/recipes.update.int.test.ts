import request from 'supertest';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, getContainer, registerAndLogin } from '../helpers/test-app';

// PATCH /api/v1/recipes/:id through the real app (in-memory repositories).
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
  const patch = (token: string, body: object, target = id) =>
    request(app).patch(`/api/v1/recipes/${target}`).set(bearer(token)).send(body);
  const read = async () =>
    (await request(app).get(`/api/v1/recipes/${id}`).set(bearer(owner.token))).body.data;
  return { app, owner, id, patch, read, original: res.body.data };
}

describe('PATCH /api/v1/recipes/:id', () => {
  it('200 with the updated recipe, and a newer updatedAt', async () => {
    const { owner, patch, read, original } = await setup();
    await new Promise((resolve) => setTimeout(resolve, 5));

    const res = await patch(owner.token, {
      title: ' Strawberry cupcakes ',
      ingredients: ['strawberries'],
    });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      title: 'Strawberry cupcakes',
      ingredients: ['strawberries'],
      instructions: recipe.instructions,
      ownerId: original.ownerId,
      status: 'PRIVATE',
      createdAt: original.createdAt,
    });
    expect(Date.parse(res.body.data.updatedAt)).toBeGreaterThan(Date.parse(original.updatedAt));
    expect(await read()).toEqual(res.body.data);
  });

  it('401 without a token', async () => {
    const { app, id } = await setup();
    const res = await request(app).patch(`/api/v1/recipes/${id}`).send({ title: 'x' });
    expect(res.status).toBe(401);
  });

  it('403 for another user, and nothing changes', async () => {
    const { app, patch, read, original } = await setup();
    const other = await registerAndLogin(app);

    const res = await patch(other.token, { title: 'Hijacked' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(await read()).toEqual(original);
  });

  it.each([['c'.repeat(24)], ['not-an-id']])('404 for the id %s', async (target) => {
    const { owner, patch } = await setup();
    const res = await patch(owner.token, { title: 'x' }, target);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it.each([
    ['an empty body', {}],
    ['a blank title', { title: '  ' }],
    ['an empty ingredient list', { ingredients: [] }],
    ['a status key', { title: 'x', status: 'PUBLISHED' }],
    ['an ownerId key', { title: 'x', ownerId: 'a'.repeat(24) }],
  ])('400 for %s, and nothing changes', async (_label, body) => {
    const { owner, patch, read, original } = await setup();

    const res = await patch(owner.token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await read()).toEqual(original);
  });

  it('keeps a published recipe published and shows the change in the published view', async () => {
    const { app, owner, id, patch } = await setup();
    const { repos } = getContainer(app);
    await repos.recipes.markPublished(id, new Date());

    const res = await patch(owner.token, { title: 'Now with sprinkles' });

    expect(res.body.data.status).toBe('PUBLISHED');
    // The community endpoint is Jumana's and still answers 501, so this checks what feeds it.
    expect((await repos.published.findPublishedById(id))?.title).toBe('Now with sprinkles');
  });
});
