import type { mongo } from 'mongoose';

type Db = mongo.Db;

/**
 * Versioned database migrations. Each migration has a permanent id and is recorded in the
 * `schema_migrations` collection once it has completed, so running them again is always safe:
 * recorded migrations are skipped, and every `up` is itself idempotent (it only creates what is
 * missing), which also makes it safe on a database that was initialised by hand or by an older
 * build before migrations were recorded.
 *
 * Never edit a released migration. Add a new one with the next id instead.
 */

export const MIGRATIONS_COLLECTION = 'schema_migrations';

export interface IndexSpec {
  name: string;
  key: Record<string, 1 | -1>;
  unique?: boolean;
}

/**
 * The 001 baseline: the five collections and their indexes, written out explicitly (not derived
 * from the Mongoose models) so that this file stays a frozen record of what 001 created. A test
 * checks that the models and this baseline have not drifted apart.
 */
export const BASELINE_COLLECTIONS: Record<string, IndexSpec[]> = {
  users: [{ name: 'email_1', key: { email: 1 }, unique: true }],
  sessions: [{ name: 'userId_1', key: { userId: 1 } }],
  recipes: [
    { name: 'ownerId_1_createdAt_-1', key: { ownerId: 1, createdAt: -1 } },
    { name: 'status_1_publishedAt_-1', key: { status: 1, publishedAt: -1 } },
  ],
  savedrecipes: [
    { name: 'userId_1_recipeId_1', key: { userId: 1, recipeId: 1 }, unique: true },
    { name: 'recipeId_1', key: { recipeId: 1 } },
  ],
  importedlinks: [{ name: 'userId_1_url_1', key: { userId: 1, url: 1 }, unique: true }],
};

export interface Migration {
  id: string;
  description: string;
  up(db: Db): Promise<void>;
}

export const MIGRATIONS: Migration[] = [
  {
    id: '001-baseline',
    description: 'Create the five collections and their indexes',
    async up(db) {
      const existing = new Set(
        (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
      );
      for (const [collection, indexes] of Object.entries(BASELINE_COLLECTIONS)) {
        if (!existing.has(collection)) await db.createCollection(collection);
        for (const index of indexes) {
          await db
            .collection(collection)
            .createIndex(index.key, { name: index.name, unique: index.unique === true });
        }
      }
    },
  },
];

export interface MigrationReport {
  applied: string[];
  skipped: string[];
}

export async function runMigrations(
  db: Db,
  migrations: Migration[] = MIGRATIONS,
): Promise<MigrationReport> {
  const log = db.collection<{ _id: string }>(MIGRATIONS_COLLECTION);
  const report: MigrationReport = { applied: [], skipped: [] };

  for (const migration of migrations) {
    if (await log.findOne({ _id: migration.id })) {
      report.skipped.push(migration.id);
      continue;
    }
    await migration.up(db);
    // Recorded only after `up` finished. $setOnInsert keeps the first completion time if two
    // instances start at once (both run the idempotent `up`; one record is written).
    await log.updateOne(
      { _id: migration.id },
      { $setOnInsert: { description: migration.description, appliedAt: new Date() } },
      { upsert: true },
    );
    report.applied.push(migration.id);
  }
  return report;
}
