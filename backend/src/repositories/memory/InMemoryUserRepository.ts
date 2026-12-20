import { DuplicateKeyError } from '../types';
import type { Role, User, UserRepository, UserWithHash } from '../types';
import { InMemoryStore, isValidId } from './InMemoryStore';

function toUser(row: UserWithHash): User {
  return {
    id: row.id,
    displayName: row.displayName,
    email: row.email,
    role: row.role,
    createdAt: row.createdAt,
  };
}

export class InMemoryUserRepository implements UserRepository {
  constructor(private readonly store: InMemoryStore) {}

  async create(input: {
    displayName: string;
    email: string;
    passwordHash: string;
    role?: Role;
  }): Promise<User> {
    // Emails are stored lower-case, like the Mongo model (lowercase: true).
    const email = input.email.trim().toLowerCase();
    if (this.store.users.some((u) => u.email === email)) {
      throw new DuplicateKeyError('email already registered');
    }
    const row: UserWithHash = {
      id: this.store.nextId(),
      displayName: input.displayName,
      email,
      role: input.role ?? 'USER',
      createdAt: new Date(),
      passwordHash: input.passwordHash,
    };
    this.store.users.push(row);
    return toUser(row);
  }

  async findByEmailWithHash(email: string): Promise<UserWithHash | null> {
    const wanted = email.trim().toLowerCase();
    const row = this.store.users.find((u) => u.email === wanted);
    return row ? { ...row } : null;
  }

  async findById(id: string): Promise<User | null> {
    if (!isValidId(id)) return null;
    const row = this.store.users.find((u) => u.id === id);
    return row ? toUser(row) : null;
  }
}
