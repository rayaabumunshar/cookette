import { INVALID_ID, MISSING_ID, createUser, newId } from './helpers';
import type { MakeRepos } from './helpers';

export function describeSessionRepositoryContract(name: string, makeRepos: MakeRepos): void {
  describe(`SessionRepository contract: ${name}`, () => {
    const expiresAt = new Date('2030-01-01T00:00:00.000Z');

    it('creates a session that is not revoked', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);

      const id = newId();

      const session = await repos.sessions.create({
        id,
        userId: user.id,
        tokenHash: 'abc123',
        expiresAt,
      });

      expect(session).toMatchObject({ id, userId: user.id, tokenHash: 'abc123', revokedAt: null });
      expect(session.expiresAt).toEqual(expiresAt);
    });

    it('stores the preallocated id and token hash in one write', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      const id = newId();
      await repos.sessions.create({ id, userId: user.id, tokenHash: 'abc123', expiresAt });

      expect(await repos.sessions.findById(id)).toMatchObject({ id, tokenHash: 'abc123' });
    });

    it('revokes a session', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      const session = await repos.sessions.create({
        id: newId(),
        userId: user.id,
        tokenHash: 'h',
        expiresAt,
      });
      const at = new Date('2026-12-19T10:00:00.000Z');

      await repos.sessions.revoke(session.id, at);

      expect((await repos.sessions.findById(session.id))?.revokedAt).toEqual(at);
    });

    it('returns null for a missing or malformed id', async () => {
      const { sessions } = await makeRepos();
      expect(await sessions.findById(MISSING_ID)).toBeNull();
      expect(await sessions.findById(INVALID_ID)).toBeNull();
    });

    it('ignores revoke for unknown or malformed ids (never throws)', async () => {
      const { sessions } = await makeRepos();
      await expect(sessions.revoke(MISSING_ID, new Date())).resolves.toBeUndefined();
      await expect(sessions.revoke(INVALID_ID, new Date())).resolves.toBeUndefined();
    });
  });
}
