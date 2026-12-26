import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../../../src/http/errors';
import { createRequireAuth, requireRole } from '../../../src/middleware/auth';
import { issueSession, sha256 } from '../../../src/modules/auth/tokens';
import { createInMemoryRepositories } from '../../../src/repositories/memory';
import type { Role } from '../../../src/repositories/types';

const SECRET = 'unit-test-secret-unit-test-secret-1234';

async function setup() {
  const repos = createInMemoryRepositories();
  const user = await repos.users.create({
    displayName: 'Lina',
    email: 'lina@example.com',
    passwordHash: 'hash',
  });
  const deps = { sessions: repos.sessions, users: repos.users, secret: SECRET };
  const issue = (role: Role = 'USER') =>
    issueSession(user.id, role, { sessions: repos.sessions, secret: SECRET, expiresIn: '7d' });
  return { repos, user, deps, issue };
}

/** Runs the middleware once and returns what it passed to next(). */
async function run(handler: ReturnType<typeof createRequireAuth>, authorization?: string) {
  const req = { headers: authorization ? { authorization } : {} } as Request;
  const next = jest.fn();
  await handler(req, {} as Response, next as NextFunction);
  expect(next).toHaveBeenCalledTimes(1);
  return { req, error: next.mock.calls[0][0] as unknown };
}

function expectUnauthenticated(error: unknown) {
  expect(error).toBeInstanceOf(AppError);
  expect(error).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
}

describe('requireAuth', () => {
  it('accepts a valid token and sets req.auth', async () => {
    const { deps, user, issue } = await setup();
    const { token, sessionId } = await issue();
    const { req, error } = await run(createRequireAuth(deps), `Bearer ${token}`);
    expect(error).toBeUndefined();
    expect(req.auth).toEqual({ userId: user.id, role: 'USER', sessionId });
  });

  it('accepts a lower-case "bearer" scheme', async () => {
    const { deps, issue } = await setup();
    const { token } = await issue();
    const { error } = await run(createRequireAuth(deps), `bearer ${token}`);
    expect(error).toBeUndefined();
  });

  it('401 without an Authorization header', async () => {
    const { deps } = await setup();
    expectUnauthenticated((await run(createRequireAuth(deps))).error);
  });

  it.each(['Token abc', 'Bearer', 'Bearer ', 'Bearer a b', 'abc'])(
    '401 for the malformed header %j',
    async (header) => {
      const { deps } = await setup();
      expectUnauthenticated((await run(createRequireAuth(deps), header)).error);
    },
  );

  it('401 for a token that is not a JWT', async () => {
    const { deps } = await setup();
    expectUnauthenticated((await run(createRequireAuth(deps), 'Bearer not.a.jwt')).error);
  });

  it('401 for a token signed with another secret', async () => {
    const { deps, user } = await setup();
    const forged = jwt.sign(
      { sub: user.id, sid: '0000000000000000000000ff', role: 'ADMIN' },
      'x'.repeat(40),
    );
    expectUnauthenticated((await run(createRequireAuth(deps), `Bearer ${forged}`)).error);
  });

  it('401 when the session does not exist', async () => {
    const { deps, user } = await setup();
    const orphan = jwt.sign(
      { sub: user.id, sid: '0000000000000000000000ff', role: 'USER' },
      SECRET,
    );
    expectUnauthenticated((await run(createRequireAuth(deps), `Bearer ${orphan}`)).error);
  });

  it('401 when the session was revoked (logout)', async () => {
    const { deps, repos, issue } = await setup();
    const { token, sessionId } = await issue();
    await repos.sessions.revoke(sessionId, new Date());
    expectUnauthenticated((await run(createRequireAuth(deps), `Bearer ${token}`)).error);
  });

  it('401 when the session has expired even though the JWT is still valid', async () => {
    const { deps, issue } = await setup();
    const { token } = await issue();
    const later = () => new Date(Date.now() + 8 * 24 * 3600 * 1000);
    expectUnauthenticated(
      (await run(createRequireAuth({ ...deps, now: later }), `Bearer ${token}`)).error,
    );
  });

  it('401 when the token hash does not match the stored one', async () => {
    const { deps, repos, user } = await setup();
    const sid = '0000000000000000000000cc';
    const token = jwt.sign({ sub: user.id, sid, role: 'USER' }, SECRET, { expiresIn: '1h' });
    await repos.sessions.create({
      id: sid,
      userId: user.id,
      tokenHash: sha256('some-other-token'),
      expiresAt: new Date(Date.now() + 3600 * 1000),
    });
    expectUnauthenticated((await run(createRequireAuth(deps), `Bearer ${token}`)).error);
  });

  it("401 when the session belongs to a different user than the token's sub", async () => {
    const { deps, repos, issue } = await setup();
    const other = await repos.users.create({
      displayName: 'Other',
      email: 'other@example.com',
      passwordHash: 'hash',
    });
    const { sessionId } = await issue();
    const token = jwt.sign({ sub: other.id, sid: sessionId, role: 'USER' }, SECRET, {
      expiresIn: '1h',
    });
    expectUnauthenticated((await run(createRequireAuth(deps), `Bearer ${token}`)).error);
  });

  it('401 when the user no longer exists', async () => {
    const { deps, repos, issue } = await setup();
    const { token } = await issue();
    jest.spyOn(repos.users, 'findById').mockResolvedValueOnce(null);
    expectUnauthenticated((await run(createRequireAuth(deps), `Bearer ${token}`)).error);
  });

  it('takes the role from the database, not from the token', async () => {
    const { deps, repos, user, issue } = await setup();
    const { token } = await issue('ADMIN'); // token claims ADMIN
    jest.spyOn(repos.users, 'findById').mockResolvedValueOnce({ ...user, role: 'USER' }); // DB says USER
    const { req, error } = await run(createRequireAuth(deps), `Bearer ${token}`);
    expect(error).toBeUndefined();
    expect(req.auth?.role).toBe('USER');
  });

  it('passes repository failures on as errors instead of crashing', async () => {
    const { deps, repos, issue } = await setup();
    const { token } = await issue();
    jest.spyOn(repos.sessions, 'findById').mockRejectedValueOnce(new Error('db down'));
    const { error } = await run(createRequireAuth(deps), `Bearer ${token}`);
    expect(error).toEqual(new Error('db down'));
  });
});

describe('requireRole', () => {
  const call = (role: Role, auth?: Request['auth']) => {
    const next = jest.fn();
    requireRole('ADMIN')({ auth } as Request, {} as Response, next as NextFunction);
    expect(next).toHaveBeenCalledTimes(1);
    return { error: next.mock.calls[0][0] as unknown, role };
  };

  it('lets an ADMIN through', () => {
    expect(call('ADMIN', { userId: 'u', role: 'ADMIN', sessionId: 's' }).error).toBeUndefined();
  });

  it('403 FORBIDDEN for a USER', () => {
    const { error } = call('USER', { userId: 'u', role: 'USER', sessionId: 's' });
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('401 when requireAuth did not run first', () => {
    expectUnauthenticated(call('ADMIN', undefined).error);
  });
});
