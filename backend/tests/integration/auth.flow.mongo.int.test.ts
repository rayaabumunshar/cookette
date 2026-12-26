import request from 'supertest';
import type { AuthResult } from '../../src/contracts/api-types';
import { buildTestApp } from '../helpers/test-app';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// The whole auth flow against a real MongoDB (memory server) and the real Mongo repositories:
// register -> me -> login -> logout -> token rejected. Proves session revocation works in the database.
const account = { displayName: 'Maya', email: 'Maya@Example.com', password: 'cookie123' };
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeAll(startTestDb);
beforeEach(clearTestDb);
afterAll(stopTestDb);

describe('auth flow on MongoDB', () => {
  it('register, login, logout: a logged-out token stops working, other sessions keep working', async () => {
    const app = buildTestApp();

    const registered = await request(app).post('/api/v1/auth/register').send(account);
    expect(registered.status).toBe(201);
    const first = registered.body.data as AuthResult;
    expect(first.user.email).toBe('maya@example.com');

    const duplicate = await request(app).post('/api/v1/auth/register').send(account);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'maya@example.com', password: account.password });
    expect(login.status).toBe(200);
    const second = login.body.data as AuthResult;

    await request(app).get('/api/v1/auth/me').set(bearer(first.token)).expect(200);

    await request(app).post('/api/v1/auth/logout').set(bearer(first.token)).expect(204);

    await request(app).get('/api/v1/auth/me').set(bearer(first.token)).expect(401);
    await request(app).post('/api/v1/auth/logout').set(bearer(first.token)).expect(401);
    const me = await request(app).get('/api/v1/auth/me').set(bearer(second.token));
    expect(me.status).toBe(200);
    expect(me.body.data.id).toBe(first.user.id);
  });

  it('401 INVALID_CREDENTIALS for a wrong password', async () => {
    const app = buildTestApp();
    await request(app).post('/api/v1/auth/register').send(account).expect(201);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: 'wrong-password1' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});
