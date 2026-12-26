import request from 'supertest';
import type { AuthResult } from '../../src/contracts/api-types';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, registerAndLogin } from '../helpers/test-app';

// POST /api/v1/auth/logout through the real app (in-memory repositories).
const account = { displayName: 'Maya', email: 'maya@example.com', password: 'cookie123' };

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/v1/auth/logout', () => {
  it('204 with an empty body, and the token is unusable afterwards', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app, account);

    await request(app).get('/api/v1/auth/me').set(bearer(token)).expect(200);

    const res = await request(app).post('/api/v1/auth/logout').set(bearer(token));
    expect(res.status).toBe(204);
    expect(res.text).toBe('');

    const after = await request(app).get('/api/v1/auth/me').set(bearer(token));
    expect(after.status).toBe(401);
    expect(after.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('401 on a second logout with the same token', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app, account);

    await request(app).post('/api/v1/auth/logout').set(bearer(token)).expect(204);
    const again = await request(app).post('/api/v1/auth/logout').set(bearer(token));
    expect(again.status).toBe(401);
    expect(again.body.error.code).toBe('UNAUTHENTICATED');
  });

  it("keeps the same user's other session working", async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const first = await registerAndLogin(app, account);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    const second = login.body.data as AuthResult;

    await request(app).post('/api/v1/auth/logout').set(bearer(first.token)).expect(204);

    await request(app).get('/api/v1/auth/me').set(bearer(first.token)).expect(401);
    await request(app).get('/api/v1/auth/me').set(bearer(second.token)).expect(200);
  });

  it("does not affect another user's session", async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const maya = await registerAndLogin(app, account);
    const lina = await registerAndLogin(app, { email: 'lina@example.com' });

    await request(app).post('/api/v1/auth/logout').set(bearer(maya.token)).expect(204);
    await request(app).get('/api/v1/auth/me').set(bearer(lina.token)).expect(200);
  });

  it('lets the user sign in again afterwards, with a fresh token', async () => {
    const app = buildTestApp(createInMemoryRepositories());
    const { token } = await registerAndLogin(app, account);
    await request(app).post('/api/v1/auth/logout').set(bearer(token)).expect(204);

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });
    expect(login.status).toBe(200);
    const fresh = (login.body.data as AuthResult).token;
    expect(fresh).not.toBe(token);
    await request(app).get('/api/v1/auth/me').set(bearer(fresh)).expect(200);
  });

  it.each([
    ['no token', undefined],
    ['a malformed header', 'Token abc'],
    ['a garbage token', 'Bearer not-a-token'],
  ])('401 UNAUTHENTICATED with %s', async (_label, header) => {
    const req = request(buildTestApp(createInMemoryRepositories())).post('/api/v1/auth/logout');
    const res = await (header ? req.set('Authorization', header) : req);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});
