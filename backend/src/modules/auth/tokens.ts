import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { Role, SessionRepository } from '../../repositories/types';

export interface TokenClaims {
  sub: string; // user id
  sid: string; // session id
  role: Role;
}

export interface IssueSessionDeps {
  sessions: SessionRepository;
  secret: string;
  /** JWT_EXPIRES_IN, e.g. "7d". */
  expiresIn: string;
  now?: () => Date;
}

export interface IssuedSession {
  token: string;
  sessionId: string;
  expiresAt: Date;
}

const UNIT_SECONDS = { s: 1, m: 60, h: 3600, d: 86400 } as const;

/** "30m" | "12h" | "7d" -> seconds. Same format the env loader accepts. */
export function durationToSeconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value);
  const seconds = match
    ? Number(match[1]) * UNIT_SECONDS[match[2] as keyof typeof UNIT_SECONDS]
    : 0;
  if (seconds <= 0) throw new Error(`Invalid duration "${value}" (use e.g. 30m, 12h or 7d)`);
  return seconds;
}

/** Only this hash is stored server-side, never the token itself. */
export function sha256(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** 24 hex characters, the same shape as a Mongo ObjectId, so every repository accepts it as an id. */
export function generateSessionId(): string {
  return randomBytes(12).toString('hex');
}

/**
 * Creates a login session: allocate the session id, sign the JWT with it, then store the complete
 * session (token hash included) in ONE insert. The token is returned only after that write succeeds,
 * so a token that was never stored can never reach a client.
 */
export async function issueSession(
  userId: string,
  role: Role,
  deps: IssueSessionDeps,
): Promise<IssuedSession> {
  const now = (deps.now ?? (() => new Date()))();
  const issuedAt = Math.floor(now.getTime() / 1000);
  const expiresAtSeconds = issuedAt + durationToSeconds(deps.expiresIn);
  const sessionId = generateSessionId();

  const token = jwt.sign(
    { sub: userId, sid: sessionId, role, iat: issuedAt, exp: expiresAtSeconds },
    deps.secret,
    { algorithm: 'HS256' },
  );
  const expiresAt = new Date(expiresAtSeconds * 1000);

  await deps.sessions.create({ id: sessionId, userId, tokenHash: sha256(token), expiresAt });
  return { token, sessionId, expiresAt };
}

/** Returns the claims of a valid HS256 token, or null for anything else (bad signature, expired, "none"...). */
export function verifyToken(token: string, secret: string): TokenClaims | null {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload === 'string') return null;
    const { sub, sid, role } = payload;
    if (typeof sub !== 'string' || typeof sid !== 'string') return null;
    if (role !== 'USER' && role !== 'ADMIN') return null;
    return { sub, sid, role };
  } catch {
    return null;
  }
}
