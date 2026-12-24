// Repository interfaces and domain types (guide section 3.4).
// Created by COOK-18 as the contract every service is written against; owned by Sarah from COOK-34 on.
// Session creation takes the pre-allocated id and the token hash in ONE call (COOK-34/36/42):
// the id is generated before the JWT is signed, and the session is stored complete in a single insert.
export type Role = 'USER' | 'ADMIN';
export type RecipeStatus = 'PRIVATE' | 'PUBLISHED';
export type SourcePlatform =
  'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE' | 'PINTEREST' | 'FACEBOOK' | 'OTHER';

export interface User {
  id: string;
  displayName: string;
  email: string;
  role: Role;
  createdAt: Date;
}
export interface UserWithHash extends User {
  passwordHash: string;
}
export interface Session {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
}
export interface Recipe {
  id: string;
  ownerId: string;
  title: string;
  ingredients: string[];
  instructions: string;
  status: RecipeStatus;
  publishedAt: Date | null;
  /** The author's own words, written when publishing. */
  caption: string | null;
  createdAt: Date;
  updatedAt: Date;
}
export interface PublicRecipe extends Recipe {
  ownerName: string;
}
export interface SavedRecipe {
  id: string;
  recipe: PublicRecipe;
  savedAt: Date;
}
export interface ImportedLink {
  id: string;
  url: string;
  sourcePlatform: SourcePlatform;
  createdAt: Date;
}
export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface UserRepository {
  create(input: {
    displayName: string;
    email: string;
    passwordHash: string;
    role?: Role;
  }): Promise<User>;
  findByEmailWithHash(email: string): Promise<UserWithHash | null>;
  findById(id: string): Promise<User | null>;
}
export interface SessionRepository {
  create(input: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<Session>;
  findById(id: string): Promise<Session | null>;
  revoke(id: string, at: Date): Promise<void>;
}
export interface RecipeRepository {
  create(input: {
    ownerId: string;
    title: string;
    ingredients: string[];
    instructions: string;
  }): Promise<Recipe>;
  findById(id: string): Promise<Recipe | null>;
  findByOwner(ownerId: string): Promise<Recipe[]>;
  update(
    id: string,
    changes: Partial<Pick<Recipe, 'title' | 'ingredients' | 'instructions'>>,
  ): Promise<Recipe | null>;
  /** Idempotent: the first publication sets publishedAt and caption, later calls change neither. */
  markPublished(id: string, at: Date, caption?: string | null): Promise<Recipe | null>;
  deleteById(id: string): Promise<boolean>;
}
export interface PublishedRecipeQueries {
  findPublished(query: { q?: string; page: number; limit: number }): Promise<Page<PublicRecipe>>;
  findPublishedById(id: string): Promise<PublicRecipe | null>;
}
export interface SavedRecipeRepository {
  save(userId: string, recipeId: string): Promise<SavedRecipe>;
  findByUser(userId: string): Promise<SavedRecipe[]>;
  remove(userId: string, recipeId: string): Promise<boolean>;
  deleteAllForRecipe(recipeId: string): Promise<number>;
}
export interface ImportedLinkRepository {
  create(input: {
    userId: string;
    url: string;
    sourcePlatform: SourcePlatform;
  }): Promise<ImportedLink>;
  findByUser(userId: string): Promise<ImportedLink[]>;
}

export class DuplicateKeyError extends Error {}
