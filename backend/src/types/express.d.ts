import type { Role } from '../repositories/types';

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth. The only trusted source of the caller's identity. */
      auth?: { userId: string; role: Role; sessionId: string };
    }
  }
}

export {};
