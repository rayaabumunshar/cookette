import request from 'supertest';
import { verifyToken } from '../../src/modules/auth/tokens';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { buildTestApp, testEnv } from '../helpers/test-app';

// Smoke test of POST /api/v1/auth/register through the real app (routes + validation + service + errors).
// The full matrix lives in COOK-16 (auth.register.int.test.ts).
function setup() {
  const repos = createInMemoryRepositories();
  return { repos, app: buildTestApp(repos) };
}

const body = { displayName: 'Maya', email: 'Maya@Example.com', password: 'cookie123' };

describe('POST /api/v1/auth/register (smoke)', () => {
  it('201: registers, lower-cases the email and returns the AuthResult', async () => {
    const { repos, app } = setup();
    const res = await request(app).post('/api/v1/auth/register').send(body);

    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({
      displayName: 'Maya',
      email: 'maya@example.com',
      role: 'USER',
    });
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    expect(typeof res.body.data.expiresAt).toBe('string');

    const claims = verifyToken(res.body.data.token, testEnv.JWT_SECRET);
    expect(claims?.sub).toBe(res.body.data.user.id);
    expect(await repos.sessions.findById(claims!.sid)).not.toBeNull();
  });

  it('409 EMAIL_ALREADY_REGISTERED when the email is taken', async () => {
    const { app } = setup();
    await request(app).post('/api/v1/auth/register').send(body).expect(201);
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...body, email: 'maya@example.com' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'An account with this email already exists.',
      },
    });
  });

  it('400 VALIDATION_ERROR with bare field names for a weak password', async () => {
    const { app } = setup();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...body, password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      {
        path: 'password',
        message: 'Password must be 8–72 characters and include a letter and a number.',
      },
    ]);
  });

  it('400 when someone tries to choose a role', async () => {
    const { app, repos } = setup();
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...body, role: 'ADMIN' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await repos.users.findByEmailWithHash('maya@example.com')).toBeNull();
  });
});
