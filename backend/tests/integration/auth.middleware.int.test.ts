import express from 'express';
import request from 'supertest';
import { buildContainer } from '../../src/container';
import { createErrorHandler, notFoundHandler } from '../../src/http/error-handler';
import { requireAuth, requireRole } from '../../src/middleware/auth';
import { issueSession } from '../../src/modules/auth/tokens';
import { createInMemoryRepositories } from '../../src/repositories/memory';
import { testEnv } from '../helpers/test-app';

// A tiny app with two protected routes, wired the same way the real routers will be:
// requireAuth reads its repositories from app.locals.container.
async function setup() {
  const repos = createInMemoryRepositories();
  const container = buildContainer(repos, testEnv);

  const app = express();
  app.locals.container = container;
  app.get('/whoami', requireAuth, (req, res) => {
    res.json({ data: req.auth });
  });
  app.get('/admin-only', requireAuth, requireRole('ADMIN'), (_req, res) => {
    res.json({ data: 'secret' });
  });
  app.use(notFoundHandler);
  app.use(createErrorHandler('test'));

  const login = async (role: 'USER' | 'ADMIN', email: string) => {
    const user = await repos.users.create({
      displayName: 'Test',
      email,
      passwordHash: 'hash',
      role,
    });
    const session = await issueSession(user.id, role, {
      sessions: repos.sessions,
      secret: testEnv.JWT_SECRET,
      expiresIn: testEnv.JWT_EXPIRES_IN,
    });
    return { user, ...session };
  };
  return { app, repos, login };
}

describe('auth middleware on a protected route', () => {
  it('401 UNAUTHENTICATED without a token', async () => {
    const { app } = await setup();
    const res = await request(app).get('/whoami');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('401 with an invalid token', async () => {
    const { app } = await setup();
    const res = await request(app).get('/whoami').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('200 and the caller identity with a valid token', async () => {
    const { app, login } = await setup();
    const { token, user, sessionId } = await login('USER', 'a@example.com');
    const res = await request(app).get('/whoami').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ userId: user.id, role: 'USER', sessionId });
  });

  it('401 with the same token once its session is revoked, while another session still works', async () => {
    const { app, repos, login } = await setup();
    const first = await login('USER', 'b@example.com');
    const second = await issueSession(first.user.id, 'USER', {
      sessions: repos.sessions,
      secret: testEnv.JWT_SECRET,
      expiresIn: testEnv.JWT_EXPIRES_IN,
    });
    await repos.sessions.revoke(first.sessionId, new Date());

    const revoked = await request(app).get('/whoami').set('Authorization', `Bearer ${first.token}`);
    expect(revoked.status).toBe(401);
    const stillValid = await request(app)
      .get('/whoami')
      .set('Authorization', `Bearer ${second.token}`);
    expect(stillValid.status).toBe(200);
  });
});

describe('requireRole("ADMIN")', () => {
  it('401 without a token', async () => {
    const { app } = await setup();
    expect((await request(app).get('/admin-only')).status).toBe(401);
  });

  it('403 FORBIDDEN for a regular user', async () => {
    const { app, login } = await setup();
    const { token } = await login('USER', 'c@example.com');
    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('200 for an administrator', async () => {
    const { app, login } = await setup();
    const { token } = await login('ADMIN', 'd@example.com');
    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBe('secret');
  });
});
