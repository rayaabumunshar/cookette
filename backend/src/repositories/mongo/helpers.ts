import { Types } from 'mongoose';
import { DuplicateKeyError } from '../types';

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

/**
 * Only a 24-character hex string is an id. (Types.ObjectId.isValid also accepts any 12-character
 * string, which would let strange input through.) Invalid ids must answer null/false, never throw.
 */
export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && OBJECT_ID_PATTERN.test(id);
}

export function toObjectId(id: string): Types.ObjectId {
  return new Types.ObjectId(id);
}

/** Escapes regex metacharacters so a search term is always matched literally. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isMongoDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 11000
  );
}

/** Runs a write and turns Mongo's E11000 into the repository-level DuplicateKeyError. */
export async function mapDuplicateKey<T>(write: () => Promise<T>, message: string): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (isMongoDuplicateKey(error)) throw new DuplicateKeyError(message);
    throw error;
  }
}
