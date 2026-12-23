import request from 'supertest';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, getContainer, registerAndLogin } from '../helpers/test-app';

// POST /api/v1/recipes through the real app (in-memory repositories).
const recipe = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const post = (app: ReturnType<typeof buildTestApp>, token: string, body: unknown) =>
  request(app)
    .post('/api/v1/recipes')
    .set(bearer(token))
    .send(body as object);

describe('POST /api/v1/recipes', () => {
  it('401 without a token, even when the body is invalid', async () => {
    const app = buildTestApp(createInMemoryRepositories());

    const valid = await request(app).post('/api/v1/recipes').send(recipe);
    expect(valid.status).toBe(401);
    expect(valid.body.error.code).toBe('UNAUTHENTICATED');

    const invalid = await request(app).post('/api/v1/recipes').send({});
    expect(invalid.status).toBe(401);
  });

  it('401 with a token that is not valid', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const res = await post(app, 'not-a-real-token', recipe);
    expect(res.status).toBe(401);
  });

  it('201 with a PRIVATE, unpublished recipe owned by the caller', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token, user } = await registerAndLogin(app);

    const res = await post(app, token, recipe);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      ownerId: user.id,
      ...recipe,
      status: 'PRIVATE',
      publishedAt: null,
    });
    expect(res.body.data.id).toEqual(expect.any(String));
    expect(res.body.data.createdAt).toEqual(expect.any(String));
    expect(res.body.data.updatedAt).toEqual(expect.any(String));
  });

  it('trims the text it stores', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app);

    const res = await post(app, token, {
      title: '  Cupcakes ',
      ingredients: [' flour  ', 'sugar '],
      instructions: '  Bake.  ',
    });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      title: 'Cupcakes',
      ingredients: ['flour', 'sugar'],
      instructions: 'Bake.',
    });
  });

  it('stores the recipe so it belongs to the owner and to nobody else', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const maya = await registerAndLogin(app);
    const lina = await registerAndLogin(app);

    const res = await post(app, maya.token, recipe);
    expect(res.status).toBe(201);

    const { recipes } = getContainer(app).repos;
    expect((await recipes.findByOwner(maya.user.id)).map((r) => r.id)).toEqual([res.body.data.id]);
    expect(await recipes.findByOwner(lina.user.id)).toEqual([]);
  });

  it('stays private: a new recipe is not among the published recipes', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app);

    const res = await post(app, token, recipe);
    expect(res.status).toBe(201);

    // The community feed endpoint is Jumana's and still answers 501, so this checks what feeds it.
    const { published } = getContainer(app).repos;
    expect((await published.findPublished({ page: 1, limit: 50 })).items).toHaveLength(0);
    expect(await published.findPublishedById(res.body.data.id)).toBeNull();
  });

  describe('400 VALIDATION_ERROR', () => {
    const fieldsOf = (res: request.Response): string[] =>
      (res.body.error.details as { path: string }[]).map((d) => d.path);

    it('an empty body reports the three fields', async () => {
      const app = buildTestApp(createInMemoryRepositories());
      const { token } = await registerAndLogin(app);

      const res = await post(app, token, {});
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(fieldsOf(res).sort()).toEqual(['ingredients', 'instructions', 'title']);
    });

    it.each([
      ['a missing title', { ...recipe, title: undefined }, 'title'],
      ['a blank title', { ...recipe, title: '   ' }, 'title'],
      ['a title over 100 characters', { ...recipe, title: 'x'.repeat(101) }, 'title'],
      ['an empty ingredient list', { ...recipe, ingredients: [] }, 'ingredients'],
      ['a blank ingredient', { ...recipe, ingredients: ['flour', ' '] }, 'ingredients'],
      [
        'more than 50 ingredients',
        { ...recipe, ingredients: Array(51).fill('salt') },
        'ingredients',
      ],
      ['missing instructions', { ...recipe, instructions: undefined }, 'instructions'],
      [
        'instructions over 5000 characters',
        { ...recipe, instructions: 'x'.repeat(5001) },
        'instructions',
      ],
    ])('%s', async (_label, body, field) => {
      const app = buildTestApp(createInMemoryRepositories());
      const { token } = await registerAndLogin(app);

      const res = await post(app, token, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(fieldsOf(res)).toEqual([field]);
    });

    it.each([
      ['status', { status: 'PUBLISHED' }],
      ['ownerId', { ownerId: 'a'.repeat(24) }],
      ['publishedAt', { publishedAt: '2026-12-21T00:00:00.000Z' }],
    ])('rejects the extra key %s and stores nothing', async (_key, extra) => {
      const app = buildTestApp(createInMemoryRepositories());
      const { token, user } = await registerAndLogin(app);

      const res = await post(app, token, { ...recipe, ...extra });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');

      expect(await getContainer(app).repos.recipes.findByOwner(user.id)).toEqual([]);
    });
  });
});
