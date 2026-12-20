import type { Session, SessionRepository } from '../types';
import { InMemoryStore, isValidId } from './InMemoryStore';

export class InMemorySessionRepository implements SessionRepository {
  constructor(private readonly store: InMemoryStore) {}

  async create(input: { userId: string; expiresAt: Date }): Promise<Session> {
    const row: Session = {
      id: this.store.nextId(),
      userId: input.userId,
      tokenHash: '', // filled by setTokenHash once the JWT has been signed
      expiresAt: input.expiresAt,
      revokedAt: null,
    };
    this.store.sessions.push(row);
    return { ...row };
  }

  async setTokenHash(id: string, tokenHash: string): Promise<void> {
    const row = this.find(id);
    if (row) row.tokenHash = tokenHash;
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
