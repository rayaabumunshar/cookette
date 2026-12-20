import type { ImportedLink, Recipe, Session, UserWithHash } from '../types';

export interface SavedRow {
  id: string;
  userId: string;
  recipeId: string;
  savedAt: Date;
}

export interface LinkRow extends ImportedLink {
  userId: string;
}

/**
 * One shared "database" for all in-memory repositories. Sharing it is what lets
 * the recipe repository fill `ownerName` from users and the saved repository
 * populate recipes, exactly like the Mongo implementation does with populate.
 */
export class InMemoryStore {
  users: UserWithHash[] = [];
  sessions: Session[] = [];
  recipes: Recipe[] = [];
  saved: SavedRow[] = [];
  links: LinkRow[] = [];

  private counter = 0;

  /** 24-hex ids (like Mongo ObjectIds). They grow, so a larger id is a newer row. */
  nextId(): string {
    this.counter += 1;
    return this.counter.toString(16).padStart(24, '0');
  }
}

const ID_PATTERN = /^[0-9a-f]{24}$/i;

/** Mirrors "invalid ObjectId -> null/false, never throw". */
export function isValidId(id: string): boolean {
  return typeof id === 'string' && ID_PATTERN.test(id);
}
