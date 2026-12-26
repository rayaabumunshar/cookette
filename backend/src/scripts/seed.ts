import { loadEnv } from '../config/env';
import { connectDatabase, disconnectDatabase } from '../db/connect';
import { seedDemoData } from '../db/seed';
import { createMongoRepositories } from '../repositories/mongo';

// Demo data only when SEED_DEMO_DATA=true; otherwise this does nothing. Safe to run repeatedly.
async function main(): Promise<void> {
  const env = loadEnv();
  if (!env.SEED_DEMO_DATA) {
    console.log('seed: SEED_DEMO_DATA is not "true", skipping demo data.');
    return;
  }
  await connectDatabase(env.MONGODB_URI);
  try {
    const report = await seedDemoData(createMongoRepositories(), {
      password: env.SEED_DEMO_PASSWORD,
      bcryptRounds: env.BCRYPT_ROUNDS,
    });
    console.log(
      `seed: created ${report.users} users, ${report.recipes} recipes, ${report.saved} saved, ` +
        `${report.links} links (0 everywhere means it was already seeded).`,
    );
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error) => {
  console.error('seed failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
