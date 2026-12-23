import request from 'supertest';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, getContainer, registerAndLogin } from '../helpers/test-app';

// GET /api/v1/recipes and GET /api/v1/recipes/:id through the real app (in-memory repositories).
const recipe = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
type App = ReturnType<typeof buildTestApp>;

const add = async (app: App, token: string, overrides: object = {}) => {
  const res = await request(app)
    .post('/api/v1/recipes')
    .set(bearer(token))
    .send({ ...recipe, ...overrides });
  return res.body.data as { id: string };
};

describe('GET /api/v1/recipes', () => {
  it('401 without a token', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const res = await request(app).get('/api/v1/recipes');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('200 with an empty list when the user has no recipes', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app);

    const res = await request(app).get('/api/v1/recipes').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { items: [] } });
  });

  it("lists the caller's recipes in full", async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token, user } = await registerAndLogin(app);
    const a = await add(app, token, { title: 'First' });
    const b = await add(app, token, { title: 'Second' });

    const res = await request(app).get('/api/v1/recipes').set(bearer(token));
    expect(res.status).toBe(200);
    const items = res.body.data.items as { id: string; ownerId: string; status: string }[];
    expect(items.map((r) => r.id).sort()).toEqual([a.id, b.id].sort());
    expect(items.every((r) => r.ownerId === user.id && r.status === 'PRIVATE')).toBe(true);
    expect(items[0]).toEqual(
      expect.objectContaining({
        title: expect.any(String),
        ingredients: expect.any(Array),
        instructions: expect.any(String),
        publishedAt: null,
      }),
    );
  });

  it("never includes another user's recipes", async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const maya = await registerAndLogin(app);
    const lina = await registerAndLogin(app);
    const mine = await add(app, maya.token);
    await add(app, lina.token, { title: 'Lina secret' });

    const res = await request(app).get('/api/v1/recipes').set(bearer(maya.token));
    expect((res.body.data.items as { id: string }[]).map((r) => r.id)).toEqual([mine.id]);
  });

  it("includes the caller's PUBLISHED recipes as well", async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app);
    const created = await add(app, token);
    await getContainer(app).repos.recipes.markPublished(created.id, new Date());

    const res = await request(app).get('/api/v1/recipes').set(bearer(token));
    expect(res.body.data.items[0].status).toBe('PUBLISHED');
  });
});

describe('GET /api/v1/recipes/:id', () => {
  it('401 without a token', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const res = await request(app).get(`/api/v1/recipes/${'a'.repeat(24)}`);
    expect(res.status).toBe(401);
  });

  it('200 with the full recipe for its owner', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token, user } = await registerAndLogin(app);
    const created = await add(app, token);

    const res = await request(app).get(`/api/v1/recipes/${created.id}`).set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: created.id,
      ownerId: user.id,
      ...recipe,
      status: 'PRIVATE',
      publishedAt: null,
    });
  });

  it("403 FORBIDDEN for another user's recipe", async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const maya = await registerAndLogin(app);
    const lina = await registerAndLogin(app);
    const created = await add(app, maya.token);

    const res = await request(app).get(`/api/v1/recipes/${created.id}`).set(bearer(lina.token));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(JSON.stringify(res.body)).not.toContain(recipe.title);
  });

  it('404 NOT_FOUND for an id that does not exist', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app);

    const res = await request(app)
      .get(`/api/v1/recipes/${'c'.repeat(24)}`)
      .set(bearer(token));
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('404 NOT_FOUND for a malformed id', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app);

    const res = await request(app).get('/api/v1/recipes/not-an-id').set(bearer(token));
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
