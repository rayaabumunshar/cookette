import bcrypt from 'bcryptjs';
import { AppError } from '../../../src/http/errors';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { sha256, verifyToken } from '../../../src/modules/auth/tokens';
import { createInMemoryRepositories } from '../../../src/repositories/memory';
import { testEnv } from '../../helpers/test-app';

const account = { displayName: 'Maya', email: 'maya@example.com', password: 'cookie123' };

async function setup() {
  const repos = createInMemoryRepositories();
  const service = new AuthService(repos.users, repos.sessions, testEnv);
  const registered = await service.register(account);
  return { repos, service, registered };
}

async function failure(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('expected the promise to reject');
    },
    (error: unknown) => error,
  );
}

describe('AuthService.login', () => {
  it('signs in with the right password and returns the AuthResult', async () => {
    const { repos, service, registered } = await setup();
    const result = await service.login({ email: account.email, password: account.password });

    expect(result.user).toEqual(registered.user);
    expect(result.user.role).toBe('USER');

    const claims = verifyToken(result.token, testEnv.JWT_SECRET);
    expect(claims).toMatchObject({ sub: registered.user.id, role: 'USER' });
    const session = await repos.sessions.findById(claims!.sid);
    expect(session).toMatchObject({ tokenHash: sha256(result.token), revokedAt: null });
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { service } = await setup();
    const wrongPassword = await failure(
      service.login({ email: account.email, password: 'wrong-password1' }),
    );
    const unknownEmail = await failure(
      service.login({ email: 'nobody@example.com', password: account.password }),
    );

    for (const error of [wrongPassword, unknownEmail]) {
      expect(error).toBeInstanceOf(AppError);
      expect(error).toMatchObject({
        status: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect.',
      });
    }
  });

  it('does the same bcrypt comparison for an unknown email (no timing hint)', async () => {
    const { service } = await setup();
    const compare = jest.spyOn(bcrypt, 'compare');
    try {
      await failure(service.login({ email: account.email, password: 'wrong-password1' }));
      const afterKnown = compare.mock.calls.length;
      await failure(service.login({ email: 'nobody@example.com', password: 'wrong-password1' }));
      expect(afterKnown).toBe(1);
      expect(compare.mock.calls.length - afterKnown).toBe(1);
    } finally {
      compare.mockRestore();
    }
  });

  it('rejects a password that only matches in its first 72 bytes', async () => {
    const { repos, service } = await setup();
    const long = `a1${'x'.repeat(70)}`; // exactly 72 bytes
    await repos.users.create({
      displayName: 'Long',
      email: 'long@example.com',
      passwordHash: await bcrypt.hash(long, testEnv.BCRYPT_ROUNDS),
    });

    expect((await service.login({ email: 'long@example.com', password: long })).user.email).toBe(
      'long@example.com',
    );
    await expect(
      service.login({ email: 'long@example.com', password: `${long}extra` }),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('creates an independent session for every login', async () => {
    const { repos, service } = await setup();
    const first = await service.login({ email: account.email, password: account.password });
    const second = await service.login({ email: account.email, password: account.password });

    expect(first.token).not.toBe(second.token);
    const a = verifyToken(first.token, testEnv.JWT_SECRET)!;
    const b = verifyToken(second.token, testEnv.JWT_SECRET)!;
    expect(a.sid).not.toBe(b.sid);

    await repos.sessions.revoke(a.sid, new Date());
    expect((await repos.sessions.findById(a.sid))?.revokedAt).not.toBeNull();
    expect((await repos.sessions.findById(b.sid))?.revokedAt).toBeNull();
  });

  it('puts the stored role in the token, so a seeded ADMIN logs in as ADMIN', async () => {
    const { repos, service } = await setup();
    await repos.users.create({
      displayName: 'Admin',
      email: 'admin@example.com',
      passwordHash: await bcrypt.hash('AdminPass123', testEnv.BCRYPT_ROUNDS),
      role: 'ADMIN',
    });
    const result = await service.login({ email: 'admin@example.com', password: 'AdminPass123' });
    expect(result.user.role).toBe('ADMIN');
    expect(verifyToken(result.token, testEnv.JWT_SECRET)?.role).toBe('ADMIN');
  });

  it('never exposes the password hash', async () => {
    const { service } = await setup();
    const result = await service.login({ email: account.email, password: account.password });
    expect(JSON.stringify(result)).not.toContain('passwordHash');
    expect(Object.keys(result.user).sort()).toEqual([
      'createdAt',
      'displayName',
      'email',
      'id',
      'role',
    ]);
  });
});

describe('AuthService.getCurrentUser', () => {
  it('returns the user as a DTO', async () => {
    const { service, registered } = await setup();
    expect(await service.getCurrentUser(registered.user.id)).toEqual(registered.user);
  });

  it('answers 401 when the user no longer exists', async () => {
    const { service } = await setup();
    const error = await failure(service.getCurrentUser('0'.repeat(24)));
    expect(error).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
  });
});
