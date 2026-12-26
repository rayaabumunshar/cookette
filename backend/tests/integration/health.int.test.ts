import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../../src/db/connect';
import { buildTestApp, noRepositories } from '../helpers/test-app';

describe('GET /api/v1/health', () => {
  const app = buildTestApp(noRepositories);
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
  });

  afterAll(async () => {
    await disconnectDatabase();
    await mongod.stop();
  });

  it('is public and reports the database as up', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('names the deployed commit when the host provides it (the CD job waits for it)', async () => {
    expect((await request(app).get('/api/v1/health')).headers['x-commit']).toBeUndefined();
    process.env.RENDER_GIT_COMMIT = 'abc123';
    try {
      expect((await request(app).get('/api/v1/health')).headers['x-commit']).toBe('abc123');
    } finally {
      delete process.env.RENDER_GIT_COMMIT;
    }
  });

  it('answers 503 when the database is down', async () => {
    await disconnectDatabase();
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'error', db: 'down' });
  });
});
