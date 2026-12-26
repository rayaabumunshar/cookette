import { DuplicateKeyError } from '../../src/repositories/types';
import { INVALID_ID, MISSING_ID } from './helpers';
import type { MakeRepos } from './helpers';

export function describeUserRepositoryContract(name: string, makeRepos: MakeRepos): void {
  describe(`UserRepository contract: ${name}`, () => {
    it('creates a USER by default and never exposes the password hash', async () => {
      const { users } = await makeRepos();
      const user = await users.create({
        displayName: 'Maya',
        email: 'maya@example.com',
        passwordHash: 'h',
      });

      expect(user.id).toEqual(expect.any(String));
      expect(user).toMatchObject({ displayName: 'Maya', email: 'maya@example.com', role: 'USER' });
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user).not.toHaveProperty('passwordHash');
    });

    it('creates an ADMIN when asked', async () => {
      const { users } = await makeRepos();
      const admin = await users.create({
        displayName: 'Admin',
        email: 'a@example.com',
        passwordHash: 'h',
        role: 'ADMIN',
      });
      expect(admin.role).toBe('ADMIN');
    });

    it('stores the email lower-case', async () => {
      const { users } = await makeRepos();
      const user = await users.create({
        displayName: 'Maya',
        email: 'Maya@Example.COM',
        passwordHash: 'h',
      });
      expect(user.email).toBe('maya@example.com');
    });

    it('throws DuplicateKeyError for an email that is already registered (any case)', async () => {
      const { users } = await makeRepos();
      await users.create({ displayName: 'Maya', email: 'maya@example.com', passwordHash: 'h' });
      await expect(
        users.create({ displayName: 'Other', email: 'MAYA@example.com', passwordHash: 'h2' }),
      ).rejects.toBeInstanceOf(DuplicateKeyError);
    });

    it('finds a user by email with the hash, case-insensitively', async () => {
      const { users } = await makeRepos();
      const created = await users.create({
        displayName: 'Maya',
        email: 'maya@example.com',
        passwordHash: 'secret-hash',
      });

      const found = await users.findByEmailWithHash('Maya@Example.com');
      expect(found).toMatchObject({ id: created.id, passwordHash: 'secret-hash' });
    });

    it('returns null for an unknown email', async () => {
      const { users } = await makeRepos();
      expect(await users.findByEmailWithHash('nobody@example.com')).toBeNull();
    });

    it('finds a user by id without the hash', async () => {
      const { users } = await makeRepos();
      const created = await users.create({
        displayName: 'Maya',
        email: 'maya@example.com',
        passwordHash: 'h',
      });

      const found = await users.findById(created.id);
      expect(found).toMatchObject({ id: created.id, displayName: 'Maya' });
      expect(found).not.toHaveProperty('passwordHash');
    });

    it('returns null for a missing or malformed id (never throws)', async () => {
      const { users } = await makeRepos();
      expect(await users.findById(MISSING_ID)).toBeNull();
      expect(await users.findById(INVALID_ID)).toBeNull();
    });
  });
}
