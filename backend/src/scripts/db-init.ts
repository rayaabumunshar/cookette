import { loadEnv } from '../config/env';
import { connectDatabase, disconnectDatabase } from '../db/connect';
import { initDatabase } from '../db/init';
import { createMongoRepositories } from '../repositories/mongo';
import mongoose from 'mongoose';

// Idempotent: run it on every start. Applies pending migrations (indexes) and creates the first
// admin from ADMIN_EMAIL / ADMIN_PASSWORD when that account does not exist yet.
async function main(): Promise<void> {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);
  try {
    const report = await initDatabase(mongoose.connection.db!, createMongoRepositories(), env);
    console.log(
      `db:init: migrations applied [${report.migrations.applied.join(', ')}], ` +
        `already applied [${report.migrations.skipped.join(', ')}]; admin: ${report.admin}`,
    );
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('db:init failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
