import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import type { AuthResult } from '../../src/contracts/api-types';
import { verifyToken } from '../../src/modules/auth/tokens';
import { buildTestApp, testEnv } from '../helpers/test-app';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/test-db';

// COOK-16 / TC-01: "Register a new user", automated. Everything runs through the real Express app
// against a real MongoDB (mongodb-memory-server) with the real Mongo repositories, so it also
// proves what ends up in the database (lower-cased email, hashed password, one session per sign-up).
const REGISTER = '/api/v1/auth/register';
const valid = { displayName: 'Maya', email: 'Maya@Example.com', password: 'cookie123' };

const collection = (name: string) => mongoose.connection.collection(name);
const countUsers = () => collection('users').countDocuments();
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const register = (body: unknown) =>
  request(buildTestApp())
    .post(REGISTER)
    .send(body as object);

beforeAll(startTestDb);
beforeEach(clearTestDb);
afterAll(stopTestDb);

describe('TC-01: POST /api/v1/auth/register', () => {
  describe('success', () => {
    it('201: creates the account and returns the user, a token and its expiry', async () => {
      const res = await register(valid);

      expect(res.status).toBe(201);
      const result = res.body.data as AuthResult;
      expect(result.user).toEqual({
        id: expect.stringMatching(/^[0-9a-f]{24}$/),
        displayName: 'Maya',
        email: 'maya@example.com',
        role: 'USER',
        createdAt: expect.any(String),
      });
      expect(new Date(result.user.createdAt).toISOString()).toBe(result.user.createdAt);
      expect(typeof result.token).toBe('string');
      expect(new Date(result.expiresAt).getTime()).toBeGreaterThan(Date.now());
      expect(await countUsers()).toBe(1);
    });

    it('never returns the password or its hash', async () => {
      const res = await register(valid);

      expect(res.body.data.user).not.toHaveProperty('passwordHash');
      expect(res.body.data.user).not.toHaveProperty('password');
      expect(res.text).not.toContain('cookie123');
      expect(res.text).not.toContain('$2');
    });

    it('stores the email lower-cased, and trims the email and the display name', async () => {
      const res = await register({
        displayName: '  Maya  ',
        email: '  Maya@EXAMPLE.com  ',
        password: 'cookie123',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user).toMatchObject({ displayName: 'Maya', email: 'maya@example.com' });
      const stored = await collection('users').findOne({});
      expect(stored).toMatchObject({ displayName: 'Maya', email: 'maya@example.com' });
    });

    it('signs the new user in: one live session is stored for the returned token', async () => {
      const res = await register(valid);
      const { token, user } = res.body.data as AuthResult;

      const claims = verifyToken(token, testEnv.JWT_SECRET);
      expect(claims?.sub).toBe(user.id);
      const sessions = await collection('sessions').find({}).toArray();
      expect(sessions).toHaveLength(1);
      expect(sessions[0]).toMatchObject({ revokedAt: null });
      expect(sessions[0]?._id.toString()).toBe(claims?.sid);
      expect(sessions[0]?.userId.toString()).toBe(user.id);
      expect(sessions[0]?.tokenHash).toEqual(expect.any(String));
      expect(sessions[0]?.tokenHash).not.toBe(token); // only a hash of the token is kept
    });

    it('the returned token works on GET /auth/me', async () => {
      const app = buildTestApp();
      const registered = await request(app).post(REGISTER).send(valid).expect(201);
      const { token, user } = registered.body.data as AuthResult;

      const me = await request(app).get('/api/v1/auth/me').set(bearer(token));

      expect(me.status).toBe(200);
      expect(me.body.data).toEqual(user);
    });

    it('two different people can register', async () => {
      const app = buildTestApp();
      await request(app).post(REGISTER).send(valid).expect(201);
      await request(app)
        .post(REGISTER)
        .send({ displayName: 'Lina', email: 'lina@example.com', password: 'cookie123' })
        .expect(201);

      expect(await countUsers()).toBe(2);
    });
  });

  describe('password is stored hashed', () => {
    it('keeps a bcrypt hash, never the password, and the hash verifies', async () => {
      await register(valid).expect(201);

      const stored = await collection('users').findOne({});
      expect(stored?.passwordHash).toMatch(/^\$2[aby]\$\d{2}\$/);
      expect(stored?.passwordHash).not.toBe('cookie123');
      expect(JSON.stringify(stored)).not.toContain('cookie123');
      expect(await bcrypt.compare('cookie123', stored?.passwordHash)).toBe(true);
      expect(await bcrypt.compare('cookie1234', stored?.passwordHash)).toBe(false);
    });

    it('salts: the same password gives a different hash for each user', async () => {
      const app = buildTestApp();
      await request(app).post(REGISTER).send(valid).expect(201);
      await request(app)
        .post(REGISTER)
        .send({ ...valid, email: 'other@example.com' })
        .expect(201);

      const hashes = (await collection('users').find({}).toArray()).map((u) => u.passwordHash);
      expect(new Set(hashes).size).toBe(2);
    });
  });

  describe('409: email already registered', () => {
    const conflict = {
      error: {
        code: 'EMAIL_ALREADY_REGISTERED',
        message: 'An account with this email already exists.',
      },
    };

    it('rejects a second sign-up with the same email', async () => {
      const app = buildTestApp();
      await request(app).post(REGISTER).send(valid).expect(201);

      const res = await request(app).post(REGISTER).send(valid);

      expect(res.status).toBe(409);
      expect(res.body).toEqual(conflict);
      expect(await countUsers()).toBe(1);
    });

    it('treats the email case-insensitively and ignores surrounding spaces', async () => {
      const app = buildTestApp();
      await request(app).post(REGISTER).send(valid).expect(201);

      const res = await request(app)
        .post(REGISTER)
        .send({ ...valid, email: '  MAYA@example.COM ' });

      expect(res.status).toBe(409);
      expect(await countUsers()).toBe(1);
    });

    it('leaves the original account untouched (the second password does not replace it)', async () => {
      const app = buildTestApp();
      await request(app).post(REGISTER).send(valid).expect(201);

      await request(app)
        .post(REGISTER)
        .send({ displayName: 'Impostor', email: valid.email, password: 'hijack1234' })
        .expect(409);

      const stored = await collection('users').findOne({});
      expect(stored?.displayName).toBe('Maya');
      expect(await bcrypt.compare('cookie123', stored?.passwordHash)).toBe(true);
    });

    it('two simultaneous sign-ups with one email: exactly one wins (the database index decides)', async () => {
      const app = buildTestApp();

      const results = await Promise.all([
        request(app).post(REGISTER).send(valid),
        request(app).post(REGISTER).send(valid),
      ]);

      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await countUsers()).toBe(1);
      expect(await collection('sessions').countDocuments()).toBe(1);
    });
  });

  describe('400: validation', () => {
    const detailsOf = (res: request.Response) =>
      (res.body.error.details as { path: string; message: string }[]).map((d) => d.path).sort();

    it.each(['displayName', 'email', 'password'])(
      'a missing %s is rejected and named',
      async (field) => {
        const body: Record<string, unknown> = { ...valid };
        delete body[field];

        const res = await register(body);

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(detailsOf(res)).toEqual([field]);
        expect(await countUsers()).toBe(0);
      },
    );

    it('an empty object reports all three fields', async () => {
      const res = await register({});

      expect(res.status).toBe(400);
      expect(detailsOf(res)).toEqual(['displayName', 'email', 'password']);
    });

    it('a request with no body at all is a 400, not a server error', async () => {
      const res = await request(buildTestApp()).post(REGISTER);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('malformed JSON is a 400, not a server error', async () => {
      const res = await request(buildTestApp())
        .post(REGISTER)
        .set('Content-Type', 'application/json')
        .send('{"displayName": "Maya", ');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it.each([
      ['no @', 'maya.example.com'],
      ['no domain', 'maya@'],
      ['no name', '@example.com'],
      ['spaces inside', 'ma ya@example.com'],
      ['blank', '   '],
    ])('rejects an invalid email (%s)', async (_label, email) => {
      const res = await register({ ...valid, email });

      expect(res.status).toBe(400);
      expect(detailsOf(res)).toEqual(['email']);
      expect(await countUsers()).toBe(0);
    });

    it.each([
      ['one character', 'M'],
      ['blank', '   '],
      ['over 50 characters', 'x'.repeat(51)],
    ])('rejects an invalid display name (%s)', async (_label, displayName) => {
      const res = await register({ ...valid, displayName });

      expect(res.status).toBe(400);
      expect(detailsOf(res)).toEqual(['displayName']);
    });

    it.each([
      ['wrong types', { displayName: 123, email: true, password: ['x'] }],
      ['null values', { displayName: null, email: null, password: null }],
    ])('rejects %s without crashing', async (_label, body) => {
      const res = await register(body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('400: weak password', () => {
    const weakMessage = 'Password must be 8–72 characters and include a letter and a number.';

    it.each([
      ['too short (7 characters)', 'abcde12'],
      ['no number', 'abcdefghij'],
      ['no letter', '1234567890'],
      ['73 characters', `${'a'.repeat(72)}1`],
      ['over 72 bytes (multi-byte characters)', `${'é'.repeat(36)}1`],
      ['empty', ''],
    ])('rejects a password that is %s', async (_label, password) => {
      const res = await register({ ...valid, password });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual([{ path: 'password', message: weakMessage }]);
      expect(await countUsers()).toBe(0);
    });

    it.each([
      ['exactly 8 characters', 'abcdefg1'],
      ['exactly 72 characters', `${'a'.repeat(71)}1`],
      ['non-Latin letters and digits', 'كلمةسر١٢٣٤'],
    ])('accepts a password that is %s', async (_label, password) => {
      const res = await register({ ...valid, password });

      expect(res.status).toBe(201);
    });
  });

  describe('the client cannot choose a role', () => {
    it.each(['ADMIN', 'USER', 'admin'])('400 when the request sets role to %s', async (role) => {
      const res = await register({ ...valid, role });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(await countUsers()).toBe(0);
    });

    it('400 for any other unknown field, such as isAdmin or id', async () => {
      await register({ ...valid, isAdmin: true }).expect(400);
      await register({ ...valid, id: 'f'.repeat(24) }).expect(400);
      expect(await countUsers()).toBe(0);
    });

    it('every new account is a USER, in the response, the database and /auth/me', async () => {
      const app = buildTestApp();
      const res = await request(app).post(REGISTER).send(valid).expect(201);
      const { token } = res.body.data as AuthResult;

      expect(res.body.data.user.role).toBe('USER');
      expect((await collection('users').findOne({}))?.role).toBe('USER');
      const me = await request(app).get('/api/v1/auth/me').set(bearer(token));
      expect(me.body.data.role).toBe('USER');
    });
  });
});
