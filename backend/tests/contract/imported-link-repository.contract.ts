import { DuplicateKeyError } from '../../src/repositories/types';
import { createUser } from './helpers';
import type { MakeRepos } from './helpers';

export function describeImportedLinkRepositoryContract(name: string, makeRepos: MakeRepos): void {
  describe(`ImportedLinkRepository contract: ${name}`, () => {
    it('creates a link', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);

      const link = await repos.importedLinks.create({
        userId: user.id,
        url: 'https://www.tiktok.com/@maya/video/1',
        sourcePlatform: 'TIKTOK',
      });

      expect(link.id).toEqual(expect.any(String));
      expect(link).toMatchObject({
        url: 'https://www.tiktok.com/@maya/video/1',
        sourcePlatform: 'TIKTOK',
      });
      expect(link.createdAt).toBeInstanceOf(Date);
    });

    it('throws DuplicateKeyError when a user imports the same URL twice', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      const input = {
        userId: user.id,
        url: 'https://example.com/a',
        sourcePlatform: 'OTHER' as const,
      };
      await repos.importedLinks.create(input);

      await expect(repos.importedLinks.create(input)).rejects.toBeInstanceOf(DuplicateKeyError);
    });

    it('allows the same URL for different users', async () => {
      const repos = await makeRepos();
      const a = await createUser(repos);
      const b = await createUser(repos);
      const url = 'https://example.com/shared';

      await repos.importedLinks.create({ userId: a.id, url, sourcePlatform: 'OTHER' });
      await expect(
        repos.importedLinks.create({ userId: b.id, url, sourcePlatform: 'OTHER' }),
      ).resolves.toBeDefined();
    });

    it('lists only the user’s links, newest first', async () => {
      const repos = await makeRepos();
      const a = await createUser(repos);
      const b = await createUser(repos);
      await repos.importedLinks.create({
        userId: a.id,
        url: 'https://example.com/1',
        sourcePlatform: 'OTHER',
      });
      await repos.importedLinks.create({
        userId: b.id,
        url: 'https://example.com/b',
        sourcePlatform: 'OTHER',
      });
      await repos.importedLinks.create({
        userId: a.id,
        url: 'https://example.com/2',
        sourcePlatform: 'INSTAGRAM',
      });

      const list = await repos.importedLinks.findByUser(a.id);

      expect(list.map((l) => l.url)).toEqual(['https://example.com/2', 'https://example.com/1']);
    });

    it('returns an empty list for a user with no links', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      expect(await repos.importedLinks.findByUser(user.id)).toEqual([]);
    });
  });
}
