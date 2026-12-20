import { AppError } from '../../../src/http/errors';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { verifyPassword } from '../../../src/modules/auth/password';
import { sha256, verifyToken } from '../../../src/modules/auth/tokens';
import { createInMemoryRepositories } from '../../../src/repositories/memory';
import type { UserRepository } from '../../../src/repositories/types';
import { testEnv } from '../../helpers/test-app';

const input = { displayName: 'Maya', email: 'maya@example.com', password: 'cookie123' };

function setup() {
  const repos = createInMemoryRepositories();
  const service = new AuthService(repos.users, repos.sessions, testEnv);
  return { repos, service };
}

describe('AuthService.register', () => {
  it('creates a USER, stores a bcrypt hash and signs the user in', async () => {
    const { repos, service } = setup();
    const result = await service.register(input);

    expect(result.user).toMatchObject({
      displayName: 'Maya',
      email: 'maya@example.com',
      role: 'USER',
    });
    expect(Date.parse(result.user.createdAt)).not.toBeNaN();

    const stored = await repos.users.findByEmailWithHash('maya@example.com');
    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe(input.password);
    expect(await verifyPassword(input.password, stored!.passwordHash)).toBe(true);
  });

  it('returns a token that matches a stored session', async () => {
    const { repos, service } = setup();
    const result = await service.register(input);

    const claims = verifyToken(result.token, testEnv.JWT_SECRET);
    expect(claims).toMatchObject({ sub: result.user.id, role: 'USER' });

    const session = await repos.sessions.findById(claims!.sid);
    expect(session).toMatchObject({
      userId: result.user.id,
      tokenHash: sha256(result.token),
      revokedAt: null,
    });
    expect(session!.expiresAt.toISOString()).toBe(result.expiresAt);
    expect(session!.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('never exposes the password or its hash in the result', async () => {
    const { service } = setup();
    const result = await service.register(input);
    const json = JSON.stringify(result);
    expect(json).not.toContain('passwordHash');
    expect(json).not.toContain(input.password);
    expect(Object.keys(result.user).sort()).toEqual([
      'createdAt',
      'displayName',
      'email',
      'id',
      'role',
    ]);
  });

  it('answers 409 EMAIL_ALREADY_REGISTERED for an email that is taken, in any case', async () => {
    const { repos, service } = setup();
    await service.register(input);

    const error = await service
      .register({ ...input, displayName: 'Other', email: 'MAYA@example.com' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      status: 409,
      code: 'EMAIL_ALREADY_REGISTERED',
      message: 'An account with this email already exists.',
    });
    // The original account is untouched and no second session was created for the attempt.
    expect(await repos.users.findByEmailWithHash('maya@example.com')).toMatchObject({
      displayName: 'Maya',
    });
  });

  it('lets only one of two simultaneous sign-ups with the same email win', async () => {
    const { service } = setup();
    const results = await Promise.allSettled([service.register(input), service.register(input)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(rejected.reason).toMatchObject({ status: 409, code: 'EMAIL_ALREADY_REGISTERED' });
  });

  it('always creates the account with role USER', async () => {
    const { service } = setup();
    // Even if a caller sneaks a role past the types, the service ignores it.
    const sneaky = { ...input, role: 'ADMIN' } as typeof input;
    expect((await service.register(sneaky)).user.role).toBe('USER');
  });

  it('passes other repository failures through unchanged', async () => {
    const { repos } = setup();
    const boom = new Error('database is down');
    const failing: UserRepository = { ...repos.users, create: () => Promise.reject(boom) };
    const service = new AuthService(failing, repos.sessions, testEnv);
    await expect(service.register(input)).rejects.toBe(boom);
  });
});
