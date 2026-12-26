import type { Role, User, UserRepository, UserWithHash } from '../types';
import { ensureIndexes, UserModel, type UserDoc } from './models';
import { isValidId, mapDuplicateKey, toObjectId } from './helpers';

export function toUser(doc: UserDoc): User {
  return {
    id: doc._id.toString(),
    displayName: doc.displayName,
    email: doc.email,
    role: doc.role,
    createdAt: doc.createdAt,
  };
}

export class MongoUserRepository implements UserRepository {
  async create(input: {
    displayName: string;
    email: string;
    passwordHash: string;
    role?: Role;
  }): Promise<User> {
    await ensureIndexes();
    const doc = await mapDuplicateKey(
      () =>
        UserModel.create({
          displayName: input.displayName,
          email: input.email,
          passwordHash: input.passwordHash,
          role: input.role ?? 'USER',
        }),
      'email already registered',
    );
    return toUser(doc.toObject() as UserDoc);
  }

  async findByEmailWithHash(email: string): Promise<UserWithHash | null> {
    const doc = await UserModel.findOne({ email: email.trim().toLowerCase() }).lean<UserDoc>();
    return doc ? { ...toUser(doc), passwordHash: doc.passwordHash } : null;
  }

  async findById(id: string): Promise<User | null> {
    if (!isValidId(id)) return null;
    const doc = await UserModel.findById(toObjectId(id)).lean<UserDoc>();
    return doc ? toUser(doc) : null;
  }
}
