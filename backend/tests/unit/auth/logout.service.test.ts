import { AuthService } from '../../../src/modules/auth/auth.service';
import { verifyToken } from '../../../src/modules/auth/tokens';
import { createInMemoryRepositories } from '../../../src/repositories/memory';
import { testEnv } from '../../helpers/test-app';

const account = { displayName: 'Maya', email: 'maya@example.com', password: 'cookie123' };

async function setup() {
  const repos = createInMemoryRepositories();
  const service = new AuthService(repos.users, repos.sessions, testEnv);
  const registered = await service.register(account);
  const sid = (token: string) => verifyToken(token, testEnv.JWT_SECRET)!.sid;
  return { repos, service, registered, sid };
}

describe('AuthService.logout', () => {
  it('revokes the given session with a timestamp', async () => {
    const { repos, service, registered, sid } = await setup();
    const before = Date.now();
    await service.logout(sid(registered.token));

    const session = await repos.sessions.findById(sid(registered.token));
    expect(session?.revokedAt).toBeInstanceOf(Date);
    expect(session!.revokedAt!.getTime()).toBeGreaterThanOrEqual(before);
  });

  it("leaves the same user's other sessions untouched", async () => {
    const { repos, service, registered, sid } = await setup();
    const other = await service.login({ email: account.email, password: account.password });

    await service.logout(sid(registered.token));

    expect((await repos.sessions.findById(sid(other.token)))?.revokedAt).toBeNull();
  });

  it('does not throw for a session that does not exist', async () => {
    const { service } = await setup();
    await expect(service.logout('0'.repeat(24))).resolves.toBeUndefined();
  });
});
