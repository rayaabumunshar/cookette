import request from 'supertest';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, registerAndLogin } from '../helpers/test-app';

// PATCH /api/v1/recipes/:id/publish through the real app (in-memory repositories).
const recipe = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};
const feed = '/api/v1/community/recipes';
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

async function setup() {
  const app = buildTestApp(createInMemoryRepositories());
  const owner = await registerAndLogin(app, { displayName: 'Maya' });
  const res = await request(app).post('/api/v1/recipes').set(bearer(owner.token)).send(recipe);
  const id = res.body.data.id as string;
  const publish = (token: string, body?: object, target = id) => {
    const call = request(app).patch(`/api/v1/recipes/${target}/publish`).set(bearer(token));
    return body ? call.send(body) : call;
  };
  return { app, owner, id, publish };
}

describe('PATCH /api/v1/recipes/:id/publish', () => {
  it('publishes without a body, and the recipe appears in the community feed', async () => {
    const { app, owner, id, publish } = await setup();
    expect((await request(app).get(feed)).body.data.total).toBe(0);

    const res = await publish(owner.token);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id, status: 'PUBLISHED', caption: null });
    expect(res.body.data.publishedAt).toEqual(expect.any(String));
    const list = await request(app).get(feed);
    expect(list.body.data.items[0]).toMatchObject({ id, ownerName: 'Maya', caption: null });
  });

  it('keeps the trimmed story and shows it in the feed', async () => {
    const { app, owner, publish } = await setup();

    await publish(owner.token, { caption: '  I made it and it is lovely.  ' });

    const list = await request(app).get(feed);
    expect(list.body.data.items[0].caption).toBe('I made it and it is lovely.');
  });

  it('stays published with the same publishedAt when called again', async () => {
    const { owner, publish } = await setup();
    const first = await publish(owner.token, { caption: 'First' });
    await new Promise((resolve) => setTimeout(resolve, 5));

    const again = await publish(owner.token, { caption: 'Second' });

    expect(again.status).toBe(200);
    expect(again.body.data.publishedAt).toBe(first.body.data.publishedAt);
    expect(again.body.data.caption).toBe('First');
  });

  it('401 without a token and 403 for another user; the recipe stays private', async () => {
    const { app, id, publish } = await setup();
    const other = await registerAndLogin(app);

    expect((await request(app).patch(`/api/v1/recipes/${id}/publish`)).status).toBe(401);
    const res = await publish(other.token);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect((await request(app).get(feed)).body.data.total).toBe(0);
  });

  it.each([['c'.repeat(24)], ['not-an-id']])('404 for the id %s', async (target) => {
    const { owner, publish } = await setup();
    expect((await publish(owner.token, undefined, target)).status).toBe(404);
  });

  it.each([
    ['a story over 500 characters', { caption: 'x'.repeat(501) }],
    ['a status key', { status: 'PUBLISHED' }],
    ['a publishedAt key', { publishedAt: '2020-01-01T00:00:00.000Z' }],
  ])('400 for %s, and nothing is published', async (_label, body) => {
    const { app, owner, publish } = await setup();

    const res = await publish(owner.token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect((await request(app).get(feed)).body.data.total).toBe(0);
  });
});
