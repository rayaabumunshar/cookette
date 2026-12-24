import request from 'supertest';
import { buildTestApp, getContainer, registerAndLogin, seedAdmin } from '../helpers/test-app';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// /api/v1/admin/recipes against a real MongoDB (memory server).
beforeAll(startTestDb);
beforeEach(clearTestDb);
afterAll(stopTestDb);

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const URL = '/api/v1/admin/recipes';

async function setup() {
  const app = buildTestApp();
  const { repos } = getContainer(app);
  const owner = await registerAndLogin(app);
  const add = async (title: string, publish = true) => {
    const recipe = await repos.recipes.create({
      ownerId: owner.user.id,
      title,
      ingredients: ['flour'],
      instructions: 'Bake.',
    });
    if (publish) await repos.recipes.markPublished(recipe.id, new Date());
    return recipe;
  };
  return { app, repos, owner, add, admin: await seedAdmin(app) };
}

it('401 without a token and 403 for a regular user, on both routes, deleting nothing', async () => {
  const { app, repos, owner, add } = await setup();
  const recipe = await add('Cake');

  await request(app).get(URL).expect(401);
  await request(app).delete(`${URL}/${recipe.id}`).expect(401);
  await request(app).get(URL).set(bearer(owner.token)).expect(403);
  const res = await request(app).delete(`${URL}/${recipe.id}`).set(bearer(owner.token));
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(await repos.recipes.findById(recipe.id)).not.toBeNull();
});

it('lets an admin list only published recipes', async () => {
  const { app, add, admin } = await setup();
  await add('Public cake');
  await add('Private cake', false);

  const res = await request(app).get(URL).set(bearer(admin.token)).expect(200);
  expect(res.body.data.total).toBe(1);
  expect(res.body.data.items[0]).toMatchObject({ title: 'Public cake', ownerName: 'Test User' });
});

it("204: removes the recipe from the community and from everyone's Saved", async () => {
  const { app, repos, add, admin } = await setup();
  const recipe = await add('Cake');
  const reader = await registerAndLogin(app);
  await repos.saved.save(reader.user.id, recipe.id);

  await request(app).delete(`${URL}/${recipe.id}`).set(bearer(admin.token)).expect(204);

  await request(app).get(`/api/v1/community/recipes/${recipe.id}`).expect(404);
  expect(await repos.recipes.findById(recipe.id)).toBeNull();
  expect(await repos.saved.findByUser(reader.user.id)).toEqual([]);
});

it('404 for a private, unknown or malformed id, and the private recipe survives', async () => {
  const { app, repos, add, admin } = await setup();
  const secret = await add('Secret', false);

  for (const id of [secret.id, '0'.repeat(24), 'not-an-id']) {
    const res = await request(app).delete(`${URL}/${id}`).set(bearer(admin.token));
    expect(res.status).toBe(404);
  }
  expect(await repos.recipes.findById(secret.id)).not.toBeNull();
});
