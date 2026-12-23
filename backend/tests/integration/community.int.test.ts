import request from 'supertest';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, getContainer, registerAndLogin } from '../helpers/test-app';

// GET /api/v1/community/recipes(/:id) through the real app (in-memory repositories).
const base = '/api/v1/community/recipes';

async function setup() {
  const app = buildTestApp(createInMemoryRepositories());
  const author = await registerAndLogin(app, { displayName: 'Maya' });
  const { recipes } = getContainer(app).repos;
  const add = async (title: string, publishedAt?: Date) => {
    const recipe = await recipes.create({
      ownerId: author.user.id,
      title,
      ingredients: ['flour'],
      instructions: 'Bake.',
    });
    if (publishedAt) await recipes.markPublished(recipe.id, publishedAt);
    return recipe;
  };
  return { app, add };
}

const minute = (n: number) => new Date(Date.UTC(2026, 11, 1, 0, n));

describe('GET /api/v1/community/recipes', () => {
  it('works without a token and never lists PRIVATE recipes', async () => {
    const { app, add } = await setup();
    await add('Public', minute(1));
    await add('Secret');

    const res = await request(app).get(base);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ page: 1, limit: 20, total: 1 });
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0]).toMatchObject({ title: 'Public', ownerName: 'Maya' });
    expect(JSON.stringify(res.body)).not.toContain('Secret');
  });

  it('is an empty page when nothing is published', async () => {
    const { app } = await setup();
    const res = await request(app).get(base);
    expect(res.body.data).toEqual({ items: [], page: 1, limit: 20, total: 0 });
  });

  it('pages 25 recipes as 20 and then 5, newest first', async () => {
    const { app, add } = await setup();
    for (let n = 1; n <= 25; n += 1) await add(`Recipe ${n}`, minute(n));

    const first = await request(app).get(base);
    const second = await request(app).get(`${base}?page=2`);

    expect(first.body.data.items).toHaveLength(20);
    expect(first.body.data.items[0].title).toBe('Recipe 25');
    expect(first.body.data.total).toBe(25);
    expect(second.body.data.items).toHaveLength(5);
    expect(second.body.data.items[4].title).toBe('Recipe 1');
  });

  it.each(['page=0', 'page=abc', 'limit=0', 'limit=51', 'limit=1.5'])(
    '400 for %s',
    async (query) => {
      const { app } = await setup();
      const res = await request(app).get(`${base}?${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    },
  );
});

describe('GET /api/v1/community/recipes/:id', () => {
  it('200 for a published recipe, without a token', async () => {
    const { app, add } = await setup();
    const recipe = await add('Public', minute(1));

    const res = await request(app).get(`${base}/${recipe.id}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ title: 'Public', ownerName: 'Maya' });
  });

  it('404 for a PRIVATE recipe and for ids that do not exist', async () => {
    const { app, add } = await setup();
    const secret = await add('Secret');

    for (const id of [secret.id, 'c'.repeat(24), 'not-an-id']) {
      const res = await request(app).get(`${base}/${id}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
  });
});
