import mongoose from 'mongoose';
import request from 'supertest';
import { buildTestApp, registerAndLogin } from '../helpers/test-app';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// COOK-26 / US-10 through the real app and a real MongoDB, so the unique index { userId, url }
// (not application code) is what rejects duplicates.
const LINKS = '/api/v1/imported-links';
const TIKTOK = 'https://www.tiktok.com/@chef/video/7312345678901234567';

const app = buildTestApp();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const importLink = (token: string, body: object) =>
  request(app).post(LINKS).set(bearer(token)).send(body);
const listUrls = async (token: string) => {
  const res = await request(app).get(LINKS).set(bearer(token)).expect(200);
  return (res.body.data.items as { url: string }[]).map((link) => link.url);
};
const countLinks = () => mongoose.connection.collection('importedlinks').countDocuments();

beforeAll(startTestDb);
beforeEach(clearTestDb);
afterAll(stopTestDb);

describe('POST /api/v1/imported-links', () => {
  it('201: saves the trimmed link with its platform (AC-01)', async () => {
    const { token } = await registerAndLogin(app);
    const res = await importLink(token, { url: `  ${TIKTOK}  ` });

    expect(res.status).toBe(201);
    expect(res.body.data).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{24}$/),
      url: TIKTOK,
      sourcePlatform: 'TIKTOK',
      createdAt: expect.any(String),
    });
    expect(await listUrls(token)).toEqual([TIKTOK]);
  });

  it('409 LINK_ALREADY_IMPORTED the second time, and no duplicate is stored (AC-02)', async () => {
    const { token } = await registerAndLogin(app);
    await importLink(token, { url: TIKTOK }).expect(201);
    const res = await importLink(token, { url: TIKTOK });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('LINK_ALREADY_IMPORTED');
    expect(await countLinks()).toBe(1);
  });

  it('stores one link when the same import arrives twice at once', async () => {
    const { token } = await registerAndLogin(app);
    const results = await Promise.all([
      importLink(token, { url: TIKTOK }),
      importLink(token, { url: TIKTOK }),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await countLinks()).toBe(1);
  });

  it.each([
    ['another protocol', { url: 'ftp://example.com/x' }],
    ['a script link', { url: 'javascript:alert(1)' }],
    ['text that is not a link', { url: 'not a url' }],
    ['a link without slashes', { url: 'https:example.com' }],
    ['text around the link', { url: `Look ${TIKTOK}` }],
    ['a link over 2048 characters', { url: `https://example.com/${'a'.repeat(2048)}` }],
    ['a url that is not a string', { url: 42 }],
    ['a missing url', {}],
  ])('400 on "url" for %s, and saves nothing (AC-03)', async (_label, body) => {
    const { token } = await registerAndLogin(app);
    const res = await importLink(token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      { path: 'url', message: 'Enter a valid http(s) link.' },
    ]);
    expect(await countLinks()).toBe(0);
  });

  it('400 for an unknown key, so nobody can save into another account', async () => {
    const { token } = await registerAndLogin(app);
    const res = await importLink(token, { url: TIKTOK, userId: '676302b9c1f4a2b5d0e1a010' });

    expect(res.status).toBe(400);
    expect(await countLinks()).toBe(0);
  });

  it('401 without a token', async () => {
    await request(app).post(LINKS).send({ url: TIKTOK }).expect(401);
    expect(await countLinks()).toBe(0);
  });
});

describe('GET /api/v1/imported-links', () => {
  it("lists only the caller's links, newest first", async () => {
    const maya = await registerAndLogin(app);
    const lina = await registerAndLogin(app);
    await importLink(maya.token, { url: TIKTOK }).expect(201);
    await importLink(maya.token, { url: 'https://example.com/soup' }).expect(201);
    await importLink(lina.token, { url: TIKTOK }).expect(201);

    expect(await listUrls(maya.token)).toEqual(['https://example.com/soup', TIKTOK]);
    expect(await listUrls(lina.token)).toEqual([TIKTOK]);
  });

  it('returns an empty list for a new user', async () => {
    const { token } = await registerAndLogin(app);
    expect(await listUrls(token)).toEqual([]);
  });

  it('401 without a token', async () => {
    await request(app).get(LINKS).expect(401);
  });
});
