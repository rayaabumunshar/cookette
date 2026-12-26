import type { Session, SessionRepository } from '../types';
import { InMemoryStore, isValidId } from './InMemoryStore';

export class InMemorySessionRepository implements SessionRepository {
  constructor(private readonly store: InMemoryStore) {}

  // The id is pre-allocated by the caller (it goes into the JWT before signing), and the
  // session is stored complete, hash included, in one write.
  async create(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<Session> {
    const row: Session = {
      id: input.id,
      userId: input.userId,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      revokedAt: null,
    };
    this.store.sessions.push(row);
    return { ...row };
  }

  async findById(id: string): Promise<Session | null> {
    const row = this.find(id);
    return row ? { ...row } : null;
  }

  async revoke(id: string, at: Date): Promise<void> {
    const row = this.find(id);
    if (row) row.revokedAt = at;
  }

  private find(id: string): Session | undefined {
    return isValidId(id) ? this.store.sessions.find((s) => s.id === id) : undefined;
  }
}
