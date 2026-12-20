import { timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import type { Container } from '../container';
import { AppError } from '../http/errors';
import { sha256, verifyToken } from '../modules/auth/tokens';
import type { Role, SessionRepository, UserRepository } from '../repositories/types';

export interface AuthDeps {
  sessions: SessionRepository;
  users: UserRepository;
  secret: string;
  now?: () => Date;
}

/** "Authorization: Bearer <token>" -> token, or null when missing or malformed. */
function bearerToken(req: Request): string | null {
  const parts = (req.headers.authorization ?? '').split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || parts[1] === '') return null;
  return parts[1];
}

function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Builds the authentication middleware. Every failure is the same 401 UNAUTHENTICATED, so a client
 * cannot tell a forged token from a revoked one. Checks, in order:
 * 1. Bearer header  2. signature, HS256 only, not expired  3. session exists  4. not revoked
 * 5. session not expired  6. token hash matches the stored hash  7. user still exists.
 * The role comes from the database user, never from the token.
 */
export function createRequireAuth(deps: AuthDeps): RequestHandler {
  return async (req, _res, next) => {
    try {
      const token = bearerToken(req);
      if (!token) throw AppError.unauthenticated();

      const claims = verifyToken(token, deps.secret);
      if (!claims) throw AppError.unauthenticated();

      const session = await deps.sessions.findById(claims.sid);
      if (!session || session.revokedAt !== null) throw AppError.unauthenticated();
      if (session.expiresAt.getTime() <= (deps.now ?? (() => new Date()))().getTime()) {
        throw AppError.unauthenticated();
      }
      if (session.userId !== claims.sub || !sameHash(session.tokenHash, sha256(token))) {
        throw AppError.unauthenticated();
      }

      const user = await deps.users.findById(claims.sub);
      if (!user) throw AppError.unauthenticated();

      req.auth = { userId: user.id, role: user.role, sessionId: session.id };
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Use on routes: `router.get('/', requireAuth, handler)`. Reads its repositories from the app container. */
export const requireAuth: RequestHandler = (req, res, next) => {
  const { repos, env } = req.app.locals.container as Container;
  return createRequireAuth({
    sessions: repos.sessions,
    users: repos.users,
    secret: env.JWT_SECRET,
  })(req, res, next);
};

/** Place after requireAuth. Exact match: `requireRole('ADMIN')` guards the admin endpoints. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(AppError.unauthenticated());
      return;
    }
    next(req.auth.role === role ? undefined : AppError.forbidden());
  };
}
