import { INVALID_ID, MISSING_ID, createUser } from './helpers';
import type { MakeRepos } from './helpers';

export function describeSessionRepositoryContract(name: string, makeRepos: MakeRepos): void {
  describe(`SessionRepository contract: ${name}`, () => {
    const expiresAt = new Date('2030-01-01T00:00:00.000Z');

    it('creates a session that is not revoked', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);

      const session = await repos.sessions.create({ userId: user.id, expiresAt });

      expect(session.id).toEqual(expect.any(String));
      expect(session).toMatchObject({ userId: user.id, revokedAt: null });
      expect(session.expiresAt).toEqual(expiresAt);
    });

    it('stores the token hash and returns it from findById', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      const session = await repos.sessions.create({ userId: user.id, expiresAt });

      await repos.sessions.setTokenHash(session.id, 'abc123');

      expect(await repos.sessions.findById(session.id)).toMatchObject({ id: session.id, tokenHash: 'abc123' });
    });

    it('revokes a session', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      const session = await repos.sessions.create({ userId: user.id, expiresAt });
      const at = new Date('2026-12-19T10:00:00.000Z');

      await repos.sessions.revoke(session.id, at);

      expect((await repos.sessions.findById(session.id))?.revokedAt).toEqual(at);
    });

    it('returns null for a missing or malformed id', async () => {
      const { sessions } = await makeRepos();
      expect(await sessions.findById(MISSING_ID)).toBeNull();
      expect(await sessions.findById(INVALID_ID)).toBeNull();
    });

    it('ignores setTokenHash and revoke for unknown or malformed ids (never throws)', async () => {
      const { sessions } = await makeRepos();
      await expect(sessions.setTokenHash(MISSING_ID, 'x')).resolves.toBeUndefined();
      await expect(sessions.setTokenHash(INVALID_ID, 'x')).resolves.toBeUndefined();
      await expect(sessions.revoke(MISSING_ID, new Date())).resolves.toBeUndefined();
      await expect(sessions.revoke(INVALID_ID, new Date())).resolves.toBeUndefined();
    });
  });
}
