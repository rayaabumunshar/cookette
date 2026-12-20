import type { Session, SessionRepository } from '../types';
import { ensureIndexes, SessionModel, type SessionDoc } from './models';
import { isValidId, toObjectId } from './helpers';

function toSession(doc: SessionDoc): Session {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    tokenHash: doc.tokenHash,
    expiresAt: doc.expiresAt,
    revokedAt: doc.revokedAt ?? null,
  };
}

export class MongoSessionRepository implements SessionRepository {
  /**
   * The caller pre-allocates the id (it is signed into the JWT) and supplies the token hash, so the
   * session is stored complete in a single insert: there is never a row without its hash.
   */
  async create(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<Session> {
    if (!isValidId(input.id) || !isValidId(input.userId)) {
      throw new Error('Session ids must be 24-character hex strings');
    }
    await ensureIndexes();
    const doc = await SessionModel.create({
      _id: toObjectId(input.id),
      userId: toObjectId(input.userId),
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
    });
    return toSession(doc.toObject() as SessionDoc);
  }

  async findById(id: string): Promise<Session | null> {
    if (!isValidId(id)) return null;
    const doc = await SessionModel.findById(toObjectId(id)).lean<SessionDoc>();
    return doc ? toSession(doc) : null;
  }

  async revoke(id: string, at: Date): Promise<void> {
    if (!isValidId(id)) return;
    await SessionModel.updateOne({ _id: toObjectId(id) }, { $set: { revokedAt: at } });
  }
}
