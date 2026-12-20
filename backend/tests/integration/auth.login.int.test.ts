import request from 'supertest';
import type { AuthResult, UserDTO } from '../../src/contracts/api-types';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import {
  ADMIN_TEST_EMAIL,
  ADMIN_TEST_PASSWORD,
  buildTestApp,
  registerAndLogin,
  seedAdmin,
} from '../helpers/test-app';

// POST /api/v1/auth/login and GET /api/v1/auth/me through the real app (in-memory repositories).
function setup() {
  return buildTestApp(createInMemoryRepositories());
}

const account = { displayName: 'Maya', email: 'maya@example.com', password: 'cookie123' };

describe('POST /api/v1/auth/login', () => {
  it('200: returns the same AuthResult shape as register, and the token works on /auth/me', async () => {
    const app = setup();
    await registerAndLogin(app, account);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: account.password });

    expect(res.status).toBe(200);
    const result = res.body.data as AuthResult;
    expect(result.user).toMatchObject({ email: account.email, displayName: 'Maya', role: 'USER' });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(typeof result.expiresAt).toBe('string');

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${result.token}`);
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ data: result.user });
  });

  it('is case-insensitive on the email', async () => {
    const app = setup();
    await registerAndLogin(app, account);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: '  MAYA@Example.com ', password: account.password });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(account.email);
  });

  it('401 INVALID_CREDENTIALS for a wrong password', async () => {
    const app = setup();
    await registerAndLogin(app, account);
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: 'wrong-password1' });
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' },
    });
  });

  it('401 with the same body for an unknown email', async () => {
    const app = setup();
    await registerAndLogin(app, account);
    const wrongPassword = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: account.email, password: 'wrong-password1' });
    const unknownEmail = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong-password1' });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it.each([
    ['no body', {}],
    ['no password', { email: 'maya@example.com' }],
    ['no email', { password: 'cookie123' }],
    ['empty password', { email: 'maya@example.com', password: '' }],
  ])('400 VALIDATION_ERROR for %s', async (_label, body) => {
    const res = await request(setup()).post('/api/v1/auth/login').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    for (const detail of res.body.error.details) {
      expect(['email', 'password']).toContain(detail.path);
    }
  });

  it('logs a seeded admin in with role ADMIN', async () => {
    const app = setup();
    const admin = await seedAdmin(app);
    expect(admin.user).toMatchObject({ email: ADMIN_TEST_EMAIL, role: 'ADMIN' });

    const again = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ADMIN_TEST_EMAIL, password: ADMIN_TEST_PASSWORD });
    expect(again.status).toBe(200);
    expect(again.body.data.user.role).toBe('ADMIN');
  });

  it('gives two logins two independent tokens, both valid', async () => {
    const app = setup();
    await registerAndLogin(app, account);
    const login = () =>
      request(app).post('/api/v1/auth/login').send({
        email: account.email,
        password: account.password,
      });
    const [a, b] = [
      (await login()).body.data as AuthResult,
      (await login()).body.data as AuthResult,
    ];
    expect(a.token).not.toBe(b.token);

    for (const { token } of [a, b]) {
      const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
      expect(me.status).toBe(200);
    }
  });
});

describe('GET /api/v1/auth/me', () => {
  it('200: returns the signed-in user right after register', async () => {
    const app = setup();
    const { token, user } = await registerAndLogin(app, account);
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data as UserDTO).toEqual(user);
  });

  it.each([
    ['no header', undefined],
    ['a malformed header', 'Token abc'],
    ['a garbage token', 'Bearer not-a-token'],
  ])('401 UNAUTHENTICATED with %s', async (_label, header) => {
    const req = request(setup()).get('/api/v1/auth/me');
    const res = await (header ? req.set('Authorization', header) : req);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});
