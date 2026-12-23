import request from 'supertest';
import { buildTestApp, getContainer, registerAndLogin } from '../helpers/test-app';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// Search through the real app on a real MongoDB: GET /api/v1/community/recipes?q=
const base = '/api/v1/community/recipes';

beforeAll(async () => {
  await startTestDb();
});
beforeEach(async () => {
  await clearTestDb();
});
afterAll(async () => {
  await stopTestDb();
});

async function setup() {
  const app = buildTestApp();
  const author = await registerAndLogin(app);
  const { recipes } = getContainer(app).repos;
  const add = async (title: string, ingredients: string[] = ['flour'], published = true) => {
    const recipe = await recipes.create({
      ownerId: author.user.id,
      title,
      ingredients,
      instructions: 'Bake.',
    });
    if (published) await recipes.markPublished(recipe.id, new Date());
  };
  const search = (q: string) => request(app).get(base).query({ q });
  const titles = async (q: string) =>
    ((await search(q)).body.data.items as { title: string }[]).map((r) => r.title).sort();
  return { add, search, titles };
}

describe('community search', () => {
  it('matches part of a title or an ingredient, ignoring capitals', async () => {
    const { add, titles } = await setup();
    await add('Strawberry Shortcake');
    await add('Rice pudding', ['rice', 'Cardamom pods']);
    await add('Bread');

    expect(await titles('STRAW')).toEqual(['Strawberry Shortcake']);
    expect(await titles('cardamom')).toEqual(['Rice pudding']);
    expect(await titles('  bread  ')).toEqual(['Bread']);
  });

  it('treats special characters as ordinary text', async () => {
    const { add, titles } = await setup();
    await add('Mac (and) cheese');
    await add('Bread');

    expect(await titles('.*')).toEqual([]);
    expect(await titles('(and)')).toEqual(['Mac (and) cheese']);
    expect(await titles('[')).toEqual([]);
  });

  it('never returns a PRIVATE match', async () => {
    const { add, search } = await setup();
    await add('Secret strawberry', ['strawberry'], false);

    const res = await search('strawberry');

    expect(res.body.data).toMatchObject({ items: [], total: 0 });
  });

  it('a blank search lists everything, and more than 100 characters is a 400', async () => {
    const { add, titles, search } = await setup();
    await add('Bread');

    expect(await titles('   ')).toEqual(['Bread']);
    const res = await search('x'.repeat(101));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('NFR-01: answers within 3 seconds with 200 published recipes', async () => {
    const { add, search } = await setup();
    for (let n = 1; n <= 200; n += 1) {
      await add(`Recipe ${n}`, ['flour', 'sugar', n % 10 === 0 ? 'cardamom' : 'vanilla']);
    }

    const started = Date.now();
    const res = await search('cardamom');
    const elapsed = Date.now() - started;

    expect(res.body.data.total).toBe(20);
    expect(elapsed).toBeLessThan(3000);
  });
});
