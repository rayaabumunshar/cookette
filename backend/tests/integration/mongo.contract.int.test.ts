import mongoose from 'mongoose';
import { createMongoRepositories } from '../../src/repositories/mongo';
import {
  ImportedLinkModel,
  RecipeModel,
  SavedRecipeModel,
  SessionModel,
  UserModel,
} from '../../src/repositories/mongo/models';
import { DuplicateKeyError } from '../../src/repositories/types';
import { describeImportedLinkRepositoryContract } from '../contract/imported-link-repository.contract';
import { describeRecipeRepositoryContract } from '../contract/recipe-repository.contract';
import { describeSavedRecipeRepositoryContract } from '../contract/saved-recipe-repository.contract';
import { describeSessionRepositoryContract } from '../contract/session-repository.contract';
import { describeUserRepositoryContract } from '../contract/user-repository.contract';
import {
  INVALID_ID,
  MISSING_ID,
  createPublished,
  createRecipe,
  createUser,
  newId,
} from '../contract/helpers';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// The very same contract suites that run against the in-memory repositories (tests/unit), now
// against real MongoDB. Each test starts from an empty database.
const makeRepos = async () => {
  await clearTestDb();
  return createMongoRepositories();
};

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

describeUserRepositoryContract('mongo', makeRepos);
describeSessionRepositoryContract('mongo', makeRepos);
describeRecipeRepositoryContract('mongo', makeRepos);
describeSavedRecipeRepositoryContract('mongo', makeRepos);
describeImportedLinkRepositoryContract('mongo', makeRepos);

describe('Mongo-specific behaviour', () => {
  describe('indexes', () => {
    const indexKeys = async (model: {
      listIndexes(): Promise<{ key: object; unique?: boolean }[]>;
    }) => (await model.listIndexes()).map((i) => ({ key: i.key, unique: i.unique === true }));

    it('creates the unique and query indexes the spec asks for', async () => {
      await makeRepos().then((repos) => createUser(repos)); // also triggers index creation
      await Promise.all(
        [UserModel, SessionModel, RecipeModel, SavedRecipeModel, ImportedLinkModel].map((m) =>
          m.init(),
        ),
      );

      expect(await indexKeys(UserModel)).toContainEqual({ key: { email: 1 }, unique: true });
      expect(await indexKeys(SavedRecipeModel)).toContainEqual({
        key: { userId: 1, recipeId: 1 },
        unique: true,
      });
      expect(await indexKeys(ImportedLinkModel)).toContainEqual({
        key: { userId: 1, url: 1 },
        unique: true,
      });
      expect(await indexKeys(RecipeModel)).toEqual(
        expect.arrayContaining([
          { key: { ownerId: 1, createdAt: -1 }, unique: false },
          { key: { status: 1, publishedAt: -1 }, unique: false },
        ]),
      );
    });
  });

  describe('DuplicateKeyError (enforced by the database, not just by checks)', () => {
    it('is raised for a duplicate email even for two concurrent creates', async () => {
      const { users } = await makeRepos();
      const input = { displayName: 'Maya', email: 'race@example.com', passwordHash: 'h' };

      const results = await Promise.allSettled([users.create(input), users.create(input)]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
      expect(failed.reason).toBeInstanceOf(DuplicateKeyError);
    });

    it('is raised for a duplicate save even for two concurrent saves', async () => {
      const repos = await makeRepos();
      const owner = await createUser(repos);
      const saver = await createUser(repos);
      const recipe = await createPublished(repos, owner.id, new Date());

      const results = await Promise.allSettled([
        repos.saved.save(saver.id, recipe.id),
        repos.saved.save(saver.id, recipe.id),
      ]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
      expect(failed.reason).toBeInstanceOf(DuplicateKeyError);
    });
  });

  describe('sessions', () => {
    it('inserts the session with its hash in one write and keeps the preallocated id', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);
      const id = newId();

      await repos.sessions.create({
        id,
        userId: user.id,
        tokenHash: 'hash-1',
        expiresAt: new Date('2030-01-01T00:00:00.000Z'),
      });

      const raw = await mongoose.connection.collection('sessions').findOne({});
      expect(raw?._id.toString()).toBe(id);
      expect(raw?.tokenHash).toBe('hash-1');
    });

    it('rejects a session without a token hash', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);

      await expect(
        repos.sessions.create({
          id: newId(),
          userId: user.id,
          tokenHash: '',
          expiresAt: new Date('2030-01-01T00:00:00.000Z'),
        }),
      ).rejects.toThrow(/tokenHash/);
      expect(await mongoose.connection.collection('sessions').countDocuments()).toBe(0);
    });
  });

  describe('validation', () => {
    it('rejects a recipe with no ingredients or a blank title', async () => {
      const repos = await makeRepos();
      const owner = await createUser(repos);

      await expect(createRecipe(repos, owner.id, { ingredients: [] })).rejects.toThrow();
      await expect(createRecipe(repos, owner.id, { title: '   ' })).rejects.toThrow();
    });

    it('rejects an invalid email and an unknown platform', async () => {
      const repos = await makeRepos();
      const user = await createUser(repos);

      await expect(
        repos.users.create({ displayName: 'X', email: 'not-an-email', passwordHash: 'h' }),
      ).rejects.toThrow();
      await expect(
        repos.importedLinks.create({
          userId: user.id,
          url: 'https://example.com',
          sourcePlatform: 'MYSPACE' as never,
        }),
      ).rejects.toThrow();
    });

    it('validates updates too, so a recipe cannot be blanked out', async () => {
      const repos = await makeRepos();
      const owner = await createUser(repos);
      const recipe = await createRecipe(repos, owner.id);

      await expect(repos.recipes.update(recipe.id, { title: '' })).rejects.toThrow();
      expect((await repos.recipes.findById(recipe.id))?.title).toBe(recipe.title);
    });
  });

  describe('missing and invalid ids never raise server errors', () => {
    it('answers null / false / empty for every lookup', async () => {
      const repos = await makeRepos();
      for (const id of [MISSING_ID, INVALID_ID, '', 'abcdefghijkl']) {
        expect(await repos.users.findById(id)).toBeNull();
        expect(await repos.sessions.findById(id)).toBeNull();
        expect(await repos.recipes.findById(id)).toBeNull();
        expect(await repos.recipes.findByOwner(id)).toEqual([]);
        expect(await repos.published.findPublishedById(id)).toBeNull();
        expect(await repos.saved.findByUser(id)).toEqual([]);
        expect(await repos.saved.remove(id, id)).toBe(false);
        expect(await repos.saved.deleteAllForRecipe(id)).toBe(0);
        expect(await repos.importedLinks.findByUser(id)).toEqual([]);
        await expect(repos.sessions.revoke(id, new Date())).resolves.toBeUndefined();
      }
    });
  });

  it('a PRIVATE recipe is never returned by any public query', async () => {
    const repos = await makeRepos();
    const owner = await createUser(repos, 'Maya');
    const secret = await createRecipe(repos, owner.id, { title: 'Secret soup' });

    expect((await repos.published.findPublished({ page: 1, limit: 20 })).items).toEqual([]);
    expect(
      (await repos.published.findPublished({ q: 'secret', page: 1, limit: 20 })).items,
    ).toEqual([]);
    expect(await repos.published.findPublishedById(secret.id)).toBeNull();
  });
});
