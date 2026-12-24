import mongoose from 'mongoose';
import request from 'supertest';
import { buildTestApp, registerAndLogin, seedAdmin } from '../helpers/test-app';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// COOK-25 / US-09, COOK-30 / US-14 and COOK-31 / US-15 through the real app and a real MongoDB, so the
// unique index { userId, recipeId } (not application code) is what rejects duplicates.
const SAVED = '/api/v1/saved-recipes';
const RECIPES = '/api/v1/recipes';

const app = buildTestApp();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const save = (token: string, body: object) =>
  request(app).post(SAVED).set(bearer(token)).send(body);
const countSaved = () => mongoose.connection.collection('savedrecipes').countDocuments();

async function createRecipe(token: string, publish = true, title = 'Lentil soup'): Promise<string> {
  const res = await request(app)
    .post(RECIPES)
    .set(bearer(token))
    .send({ title, ingredients: ['lentils', 'onion'], instructions: 'Simmer.' })
    .expect(201);
  const id = res.body.data.id as string;
  if (publish) await request(app).patch(`${RECIPES}/${id}/publish`).set(bearer(token)).expect(200);
  return id;
}

async function setup() {
  const maya = await registerAndLogin(app, { displayName: 'Maya' });
  const lina = await registerAndLogin(app, { displayName: 'Lina' });
  return { maya, lina, recipeId: await createRecipe(maya.token) };
}

beforeAll(startTestDb);
beforeEach(clearTestDb);
afterAll(stopTestDb);

describe('POST /api/v1/saved-recipes', () => {
  it('201: adds the recipe to the collection and leaves the recipe unchanged (AC-01)', async () => {
    const { maya, lina, recipeId } = await setup();
    const url = `/api/v1/community/recipes/${recipeId}`;
    const original = (await request(app).get(url).expect(200)).body.data;

    const res = await save(lina.token, { recipeId });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      recipe: original,
      savedAt: expect.any(String),
    });
    expect(original).toMatchObject({ ownerId: maya.user.id, ownerName: 'Maya' });
    expect((await request(app).get(url)).body.data).toEqual(original);
    const row = await mongoose.connection.collection('savedrecipes').findOne();
    expect(String(row?.userId)).toBe(lina.user.id);
    expect(String(row?.recipeId)).toBe(recipeId);
  });

  it('201 for an admin too', async () => {
    const { recipeId } = await setup();
    const admin = await seedAdmin(app);
    await save(admin.token, { recipeId }).expect(201);
  });

  it('404 for a private recipe, for its owner too (AC-02)', async () => {
    const { maya, lina } = await setup();
    const secret = await createRecipe(maya.token, false);

    for (const { token } of [lina, maya]) {
      const res = await save(token, { recipeId: secret });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
    expect(await countSaved()).toBe(0);
  });

  it.each(['f'.repeat(24), 'not-an-id'])('404 for the unknown id %s', async (recipeId) => {
    const { token } = await registerAndLogin(app);
    await save(token, { recipeId }).expect(404);
  });

  it("400 CANNOT_SAVE_OWN_RECIPE for the caller's own published recipe (AC-02)", async () => {
    const { maya, recipeId } = await setup();
    const res = await save(maya.token, { recipeId });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('CANNOT_SAVE_OWN_RECIPE');
    expect(await countSaved()).toBe(0);
  });

  it('409 ALREADY_SAVED the second time, and no duplicate is stored (AC-03)', async () => {
    const { lina, recipeId } = await setup();
    await save(lina.token, { recipeId }).expect(201);
    const res = await save(lina.token, { recipeId });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_SAVED');
    expect(await countSaved()).toBe(1);
  });

  it('stores one row when the same save arrives twice at once', async () => {
    const { lina, recipeId } = await setup();
    const results = await Promise.all([
      save(lina.token, { recipeId }),
      save(lina.token, { recipeId }),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await countSaved()).toBe(1);
  });

  it.each([
    ['a missing recipeId', {}],
    ['an empty recipeId', { recipeId: ' ' }],
    ['a recipeId that is not a string', { recipeId: { $ne: null } }],
  ])('400 on "recipeId" for %s', async (_label, body) => {
    const { token } = await registerAndLogin(app);
    const res = await save(token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      { path: 'recipeId', message: 'recipeId is required.' },
    ]);
  });

  it('400 for an unknown key, so nobody can save into another account', async () => {
    const { maya, lina, recipeId } = await setup();
    await save(lina.token, { recipeId, userId: maya.user.id }).expect(400);
    expect(await countSaved()).toBe(0);
  });

  it('401 without a token', async () => {
    await request(app)
      .post(SAVED)
      .send({ recipeId: 'f'.repeat(24) })
      .expect(401);
    expect(await countSaved()).toBe(0);
  });
});

describe('GET /api/v1/saved-recipes', () => {
  const list = (token: string) => request(app).get(SAVED).set(bearer(token));

  it("200: only the caller's saved recipes, newest first, with title and author (AC-01, AC-02)", async () => {
    const maya = await registerAndLogin(app, { displayName: 'Maya' });
    const omar = await registerAndLogin(app, { displayName: 'Omar' });
    const lina = await registerAndLogin(app, { displayName: 'Lina' });
    const soup = await createRecipe(maya.token, true, 'Lentil soup');
    const cake = await createRecipe(omar.token, true, 'Orange cake');
    // Lina saves the newer recipe first, so the order must come from the save, not the recipe.
    const first = (await save(lina.token, { recipeId: cake }).expect(201)).body.data;
    const second = (await save(lina.token, { recipeId: soup }).expect(201)).body.data;
    await save(maya.token, { recipeId: cake }).expect(201);

    const res = await list(lina.token);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ items: [second, first] });
    expect(res.body.data.items).toMatchObject([
      { recipe: { id: soup, title: 'Lentil soup', ownerName: 'Maya' } },
      { recipe: { id: cake, title: 'Orange cake', ownerName: 'Omar' } },
    ]);
  });

  it('200 with an empty list when nothing is saved, even if others saved something', async () => {
    const { maya, lina, recipeId } = await setup();
    await save(lina.token, { recipeId }).expect(201);

    const res = await list(maya.token).expect(200);
    expect(res.body.data).toEqual({ items: [] });
  });

  it('leaves out a recipe that its owner deleted', async () => {
    const { maya, lina, recipeId } = await setup();
    const kept = await createRecipe(maya.token, true, 'Orange cake');
    await save(lina.token, { recipeId }).expect(201);
    await save(lina.token, { recipeId: kept }).expect(201);

    await request(app).delete(`${RECIPES}/${recipeId}`).set(bearer(maya.token)).expect(204);

    const res = await list(lina.token).expect(200);
    expect(res.body.data.items.map((s: { recipe: { id: string } }) => s.recipe.id)).toEqual([kept]);
  });

  it('401 without a token', async () => {
    await request(app).get(SAVED).expect(401);
  });
});

describe('DELETE /api/v1/saved-recipes/:recipeId', () => {
  const remove = (token: string, recipeId: string) =>
    request(app).delete(`${SAVED}/${recipeId}`).set(bearer(token));
  const savedIds = async (token: string) => {
    const res = await request(app).get(SAVED).set(bearer(token)).expect(200);
    return res.body.data.items.map((s: { recipe: { id: string } }) => s.recipe.id);
  };

  it('204: leaves the collection, and the public recipe is unchanged (AC-01)', async () => {
    const { maya, lina, recipeId } = await setup();
    const kept = await createRecipe(maya.token, true, 'Orange cake');
    const url = `/api/v1/community/recipes/${recipeId}`;
    const original = (await request(app).get(url).expect(200)).body.data;
    await save(lina.token, { recipeId }).expect(201);
    await save(lina.token, { recipeId: kept }).expect(201);

    const res = await remove(lina.token, recipeId);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(await savedIds(lina.token)).toEqual([kept]);
    expect((await request(app).get(url).expect(200)).body.data).toEqual(original);
  });

  it('404 the second time, and the recipe can be saved again', async () => {
    const { lina, recipeId } = await setup();
    await save(lina.token, { recipeId }).expect(201);
    await remove(lina.token, recipeId).expect(204);

    const res = await remove(lina.token, recipeId);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');

    await save(lina.token, { recipeId }).expect(201);
    expect(await savedIds(lina.token)).toEqual([recipeId]);
  });

  it('404 for a recipe only someone else saved, and their row remains (AC-02)', async () => {
    const { maya, lina, recipeId } = await setup();
    const omar = await registerAndLogin(app, { displayName: 'Omar' });
    await save(lina.token, { recipeId }).expect(201);

    // Not even the recipe's owner can take it out of Lina's collection.
    for (const { token } of [omar, maya]) await remove(token, recipeId).expect(404);

    expect(await savedIds(lina.token)).toEqual([recipeId]);
  });

  it.each(['f'.repeat(24), 'not-an-id'])('404 for the unknown id %s', async (id) => {
    const { lina, recipeId } = await setup();
    await save(lina.token, { recipeId }).expect(201);

    await remove(lina.token, id).expect(404);
    expect(await countSaved()).toBe(1);
  });

  it('401 without a token', async () => {
    const { lina, recipeId } = await setup();
    await save(lina.token, { recipeId }).expect(201);

    await request(app).delete(`${SAVED}/${recipeId}`).expect(401);
    expect(await countSaved()).toBe(1);
  });
});
