import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { initDatabase } from '../../src/db/init';
import {
  BASELINE_COLLECTIONS,
  MIGRATIONS,
  MIGRATIONS_COLLECTION,
  runMigrations,
} from '../../src/db/migrations';
import { seedDemoData, SeedError } from '../../src/db/seed';
import { createMongoRepositories } from '../../src/repositories/mongo';
import {
  ImportedLinkModel,
  RecipeModel,
  SavedRecipeModel,
  SessionModel,
  UserModel,
} from '../../src/repositories/mongo/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

const db = () => mongoose.connection.db!;
const count = (collection: string) => db().collection(collection).countDocuments();
const seedOptions = { password: 'DemoPass123', bcryptRounds: 4 };
const adminEnv = {
  ADMIN_EMAIL: 'admin@example.com' as string | undefined,
  ADMIN_PASSWORD: 'AdminPass123' as string | undefined,
  ADMIN_DISPLAY_NAME: 'Site Admin' as string | undefined,
  BCRYPT_ROUNDS: 4,
};

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

/** A blank database: no documents, no custom indexes, no migration records. */
async function dropEverything(): Promise<void> {
  await mongoose.connection.dropDatabase();
}

describe('seed (demo data)', () => {
  beforeEach(clearTestDb);

  it('creates demo users, recipes, saved recipes and links', async () => {
    const repos = createMongoRepositories();

    const report = await seedDemoData(repos, seedOptions);

    expect(report).toEqual({ users: 3, recipes: 5, saved: 2, links: 3 });
    expect(await count('users')).toBe(3);
    expect(await count('recipes')).toBe(5);
  });

  it('running the seed twice creates no duplicates', async () => {
    const repos = createMongoRepositories();
    await seedDemoData(repos, seedOptions);
    const before = {
      users: await count('users'),
      recipes: await count('recipes'),
      saved: await count('savedrecipes'),
      links: await count('importedlinks'),
    };

    const second = await seedDemoData(repos, seedOptions);

    expect(second).toEqual({ users: 0, recipes: 0, saved: 0, links: 0 });
    expect({
      users: await count('users'),
      recipes: await count('recipes'),
      saved: await count('savedrecipes'),
      links: await count('importedlinks'),
    }).toEqual(before);
  });

  it('running it concurrently still creates no duplicates', async () => {
    const repos = createMongoRepositories();
    await Promise.allSettled([seedDemoData(repos, seedOptions), seedDemoData(repos, seedOptions)]);
    await seedDemoData(repos, seedOptions); // a clean run afterwards finishes the job

    expect(await count('users')).toBe(3);
    expect(await count('recipes')).toBeGreaterThanOrEqual(5);
    // Recipes have no unique key, so verify by (owner, title) instead of by count.
    const titles = await RecipeModel.aggregate([
      { $group: { _id: { o: '$ownerId', t: '$title' }, n: { $sum: 1 } } },
      { $match: { n: { $gt: 1 } } },
    ]);
    expect(titles).toEqual([]);
  });

  it('publishes the public recipes and keeps the private ones private', async () => {
    const repos = createMongoRepositories();
    await seedDemoData(repos, seedOptions);

    const feed = await repos.published.findPublished({ page: 1, limit: 50 });

    expect(feed.items.map((r) => r.title).sort()).toEqual([
      'Halloumi Salad',
      'Lentil Soup',
      'Rose Water Cupcakes',
    ]);
  });

  it('hashes the demo password and never stores it in clear text', async () => {
    const repos = createMongoRepositories();
    await seedDemoData(repos, seedOptions);

    const maya = await repos.users.findByEmailWithHash('maya.demo@example.com');

    expect(maya?.passwordHash).not.toContain('DemoPass123');
    expect(await bcrypt.compare('DemoPass123', maya!.passwordHash)).toBe(true);
  });

  it('does not change or remove anything that already exists', async () => {
    const repos = createMongoRepositories();
    const existing = await repos.users.create({
      displayName: 'Real Maya',
      email: 'maya.demo@example.com',
      passwordHash: 'real-hash',
    });

    await seedDemoData(repos, seedOptions);

    const maya = await repos.users.findByEmailWithHash('maya.demo@example.com');
    expect(maya).toMatchObject({
      id: existing.id,
      displayName: 'Real Maya',
      passwordHash: 'real-hash',
    });
  });

  it('refuses to seed without a usable demo password', async () => {
    const repos = createMongoRepositories();
    await expect(
      seedDemoData(repos, { password: undefined, bcryptRounds: 4 }),
    ).rejects.toBeInstanceOf(SeedError);
    await expect(
      seedDemoData(repos, { password: 'short', bcryptRounds: 4 }),
    ).rejects.toBeInstanceOf(SeedError);
    expect(await count('users')).toBe(0);
  });
});

describe('db-init (baseline migration and admin)', () => {
  beforeEach(dropEverything);

  const indexNames = async (collection: string) =>
    (await db().collection(collection).listIndexes().toArray()).map((i) => i.name);

  it('on a blank database creates the five collections, their indexes and the migration record', async () => {
    const report = await initDatabase(db(), createMongoRepositories(), adminEnv);

    expect(report.migrations).toEqual({ applied: ['001-baseline'], skipped: [] });
    for (const [collection, indexes] of Object.entries(BASELINE_COLLECTIONS)) {
      expect(await indexNames(collection)).toEqual(
        expect.arrayContaining(indexes.map((i) => i.name)),
      );
    }
    const record = await db()
      .collection(MIGRATIONS_COLLECTION)
      .findOne({ _id: '001-baseline' as never });
    expect(record?.appliedAt).toBeInstanceOf(Date);
  });

  it('is safe to rerun: the second run applies nothing', async () => {
    await initDatabase(db(), createMongoRepositories(), adminEnv);

    const second = await initDatabase(db(), createMongoRepositories(), adminEnv);

    expect(second.migrations).toEqual({ applied: [], skipped: ['001-baseline'] });
    expect(second.admin).toBe('exists');
    expect(await count(MIGRATIONS_COLLECTION)).toBe(1);
  });

  it('on a previously initialised database (no migration record yet) completes and records it', async () => {
    // Initialised by the repositories' own index creation, as before migrations existed.
    await Promise.all(
      [UserModel, SessionModel, RecipeModel, SavedRecipeModel, ImportedLinkModel].map((m) =>
        m.createIndexes(),
      ),
    );
    await UserModel.create({
      displayName: 'Existing',
      email: 'existing@example.com',
      passwordHash: 'h',
    });
    expect(await count(MIGRATIONS_COLLECTION)).toBe(0);

    const report = await runMigrations(db());

    expect(report.applied).toEqual(['001-baseline']);
    expect(await count('users')).toBe(1); // existing data untouched
    expect(await count(MIGRATIONS_COLLECTION)).toBe(1);
  });

  it('the baseline matches the Mongoose models (no drift)', async () => {
    const models = [UserModel, SessionModel, RecipeModel, SavedRecipeModel, ImportedLinkModel];
    for (const model of models) {
      const collection = model.collection.name;
      const baseline = BASELINE_COLLECTIONS[collection];
      expect(baseline).toBeDefined();
      const fromModel = model.schema
        .indexes()
        .map(([key, options]) => ({ key, unique: options?.unique === true }));
      const fromBaseline = baseline!.map((i) => ({ key: i.key, unique: i.unique === true }));
      expect(fromBaseline).toEqual(expect.arrayContaining(fromModel));
      expect(fromModel).toHaveLength(fromBaseline.length);
    }
    expect(Object.keys(BASELINE_COLLECTIONS)).toHaveLength(models.length);
    expect(MIGRATIONS.map((m) => m.id)).toEqual(['001-baseline']);
  });

  it('enforces the baseline unique indexes', async () => {
    await initDatabase(db(), createMongoRepositories(), {
      ...adminEnv,
      ADMIN_EMAIL: undefined,
      ADMIN_PASSWORD: undefined,
    });
    const users = db().collection('users');
    await users.insertOne({ email: 'dup@example.com' });

    await expect(users.insertOne({ email: 'dup@example.com' })).rejects.toThrow(/E11000/);
  });

  describe('admin account', () => {
    it('creates an ADMIN with a hashed password', async () => {
      const repos = createMongoRepositories();

      const report = await initDatabase(db(), repos, adminEnv);

      expect(report.admin).toBe('created');
      const admin = await repos.users.findByEmailWithHash('admin@example.com');
      expect(admin).toMatchObject({ role: 'ADMIN', displayName: 'Site Admin' });
      expect(await bcrypt.compare('AdminPass123', admin!.passwordHash)).toBe(true);
    });

    it('does not overwrite an existing account on later runs', async () => {
      const repos = createMongoRepositories();
      await initDatabase(db(), repos, adminEnv);
      const before = await repos.users.findByEmailWithHash('admin@example.com');

      await initDatabase(db(), repos, { ...adminEnv, ADMIN_PASSWORD: 'ChangedPass999' });

      const after = await repos.users.findByEmailWithHash('admin@example.com');
      expect(after?.passwordHash).toBe(before?.passwordHash);
      expect(await count('users')).toBe(1);
    });

    it('skips the admin when neither variable is set', async () => {
      const report = await initDatabase(db(), createMongoRepositories(), {
        ...adminEnv,
        ADMIN_EMAIL: undefined,
        ADMIN_PASSWORD: undefined,
      });
      expect(report.admin).toBe('skipped');
      expect(await count('users')).toBe(0);
    });

    it('fails clearly when only one of the two variables is set, or the password is weak', async () => {
      const repos = createMongoRepositories();
      await expect(
        initDatabase(db(), repos, { ...adminEnv, ADMIN_PASSWORD: undefined }),
      ).rejects.toThrow(/must be set together/);
      await expect(
        initDatabase(db(), repos, { ...adminEnv, ADMIN_PASSWORD: 'short' }),
      ).rejects.toThrow(/at least 8/);
    });
  });
});
