import jwt from 'jsonwebtoken';
import { createInMemoryRepositories } from '../../../src/repositories/memory';
import {
  durationToSeconds,
  generateSessionId,
  issueSession,
  sha256,
  verifyToken,
} from '../../../src/modules/auth/tokens';

const SECRET = 'unit-test-secret-unit-test-secret-1234';
const USER_ID = '0000000000000000000000aa';

function base64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

describe('sha256', () => {
  it('matches the known SHA-256 test vector', () => {
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('generateSessionId', () => {
  it('returns 24 hex characters and is unique', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateSessionId()));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{24}$/);
  });
});

describe('durationToSeconds', () => {
  it.each([
    ['30s', 30],
    ['30m', 1800],
    ['12h', 43200],
    ['7d', 604800],
  ])('%s -> %i', (value, seconds) => {
    expect(durationToSeconds(value)).toBe(seconds);
  });

  it.each(['', '7', 'd', '7w', '-1d', '0d', '1.5h'])('rejects %j', (value) => {
    expect(() => durationToSeconds(value)).toThrow();
  });
});

describe('issueSession', () => {
  const now = new Date('2026-12-20T10:00:00.000Z');

  it('stores one complete session and returns a token that matches it', async () => {
    const { sessions } = createInMemoryRepositories();
    const issued = await issueSession(USER_ID, 'USER', {
      sessions,
      secret: SECRET,
      expiresIn: '7d',
      now: () => now,
    });

    const stored = await sessions.findById(issued.sessionId);
    expect(stored).toEqual({
      id: issued.sessionId,
      userId: USER_ID,
      tokenHash: sha256(issued.token),
      expiresAt: new Date('2026-12-27T10:00:00.000Z'),
      revokedAt: null,
    });
    expect(issued.expiresAt).toEqual(stored?.expiresAt);
  });

  it('signs HS256 with sub, sid and role claims and the same expiry as the session', async () => {
    const { sessions } = createInMemoryRepositories();
    const issued = await issueSession(USER_ID, 'ADMIN', {
      sessions,
      secret: SECRET,
      expiresIn: '1h',
      now: () => now,
    });

    const decoded = jwt.decode(issued.token, { complete: true });
    expect(decoded?.header.alg).toBe('HS256');
    expect(decoded?.payload).toMatchObject({
      sub: USER_ID,
      sid: issued.sessionId,
      role: 'ADMIN',
      exp: Math.floor(issued.expiresAt.getTime() / 1000),
    });
  });

  it('creates an independent session on every call', async () => {
    const { sessions } = createInMemoryRepositories();
    const deps = { sessions, secret: SECRET, expiresIn: '7d', now: () => now };
    const first = await issueSession(USER_ID, 'USER', deps);
    const second = await issueSession(USER_ID, 'USER', deps);
    expect(first.sessionId).not.toBe(second.sessionId);
    expect(first.token).not.toBe(second.token);
  });

  it('does not hand out a token when the session cannot be stored', async () => {
    const { sessions } = createInMemoryRepositories();
    jest.spyOn(sessions, 'create').mockRejectedValueOnce(new Error('db down'));
    await expect(
      issueSession(USER_ID, 'USER', { sessions, secret: SECRET, expiresIn: '7d' }),
    ).rejects.toThrow('db down');
  });
});

describe('verifyToken', () => {
  const claims = { sub: USER_ID, sid: '0000000000000000000000bb', role: 'USER' };

  it('accepts a valid token and returns its claims', () => {
    const token = jwt.sign(claims, SECRET, { algorithm: 'HS256', expiresIn: '1h' });
    expect(verifyToken(token, SECRET)).toEqual(claims);
  });

  it('rejects a token signed with another secret', () => {
    const token = jwt.sign(claims, 'another-secret-another-secret-12345', { algorithm: 'HS256' });
    expect(verifyToken(token, SECRET)).toBeNull();
  });

  it('rejects an unsigned "alg: none" token', () => {
    const token = `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url(claims)}.`;
    expect(verifyToken(token, SECRET)).toBeNull();
  });

  it('rejects a token signed with another algorithm, even with the right secret', () => {
    const token = jwt.sign(claims, SECRET, { algorithm: 'HS384' });
    expect(verifyToken(token, SECRET)).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = jwt.sign({ ...claims, exp: Math.floor(Date.now() / 1000) - 60 }, SECRET);
    expect(verifyToken(token, SECRET)).toBeNull();
  });

  it.each([
    ['no sid', { sub: USER_ID, role: 'USER' }],
    ['no sub', { sid: claims.sid, role: 'USER' }],
    ['unknown role', { ...claims, role: 'SUPERUSER' }],
    ['numeric sub', { ...claims, sub: 42 }],
  ])('rejects a token with %s', (_label, payload) => {
    expect(verifyToken(jwt.sign(payload, SECRET, { algorithm: 'HS256' }), SECRET)).toBeNull();
  });

  it.each(['', 'abc', 'a.b.c', 'Bearer x'])('rejects garbage %j', (token) => {
    expect(verifyToken(token, SECRET)).toBeNull();
  });
});
