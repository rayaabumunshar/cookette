import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../../src/db/connect';

let server: MongoMemoryServer | undefined;

/** Starts an in-memory MongoDB and connects mongoose to it. Returns the URI. */
export async function startTestDb(): Promise<string> {
  server = await MongoMemoryServer.create();
  const uri = server.getUri();
  await connectDatabase(uri);
  return uri;
}

/** Empties every collection so each test starts from a blank database. */
export async function clearTestDb(): Promise<void> {
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function stopTestDb(): Promise<void> {
  await disconnectDatabase();
  await server?.stop();
  server = undefined;
}
