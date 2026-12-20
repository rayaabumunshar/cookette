import { disconnectDatabase, isDatabaseUp } from '../../src/db/connect';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';
import mongoose from 'mongoose';

describe('database connection', () => {
  afterEach(async () => {
    await stopTestDb();
  });

  it('AC-01: reports the database as up when connected to a valid MONGODB_URI', async () => {
    expect(await isDatabaseUp()).toBe(false);
    await startTestDb();
    expect(await isDatabaseUp()).toBe(true);
  });

  it('reports the database as down after disconnecting', async () => {
    await startTestDb();
    await disconnectDatabase();
    expect(await isDatabaseUp()).toBe(false);
  });

  it('clearTestDb empties every collection', async () => {
    await startTestDb();
    const items = mongoose.connection.collection('items');
    await items.insertOne({ a: 1 });
    await clearTestDb();
    expect(await items.countDocuments()).toBe(0);
  });
});
