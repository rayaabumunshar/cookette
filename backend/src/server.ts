import { createApp } from './app';
import { buildContainer } from './container';
import { loadEnv } from './config/env';
import { connectDatabase, disconnectDatabase } from './db/connect';

async function main(): Promise<void> {
  const env = loadEnv();
  await connectDatabase(env.MONGODB_URI);

  const app = createApp(buildContainer(undefined, env));
  const server = app.listen(env.PORT, () => {
    console.log(`Cookette API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('Failed to start the server:', error);
  process.exit(1);
});
