// CANONICAL COPY — edit only in backend/src/contracts/api-types.ts, then copy to mobile/src/api/types.ts.
// CI runs scripts/check-contracts.mjs and fails if the two files differ.
export type Role = 'USER' | 'ADMIN';
export type RecipeStatus = 'PRIVATE' | 'PUBLISHED';
export type SourcePlatform = 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE' | 'PINTEREST' | 'FACEBOOK' | 'OTHER';

export interface UserDTO { id: string; displayName: string; email: string; role: Role; createdAt: string; }
export interface AuthResult { user: UserDTO; token: string; expiresAt: string; }
export interface RecipeDTO { id: string; ownerId: string; title: string; ingredients: string[]; instructions: string;
  status: RecipeStatus; publishedAt: string | null; caption: string | null; createdAt: string; updatedAt: string; }
export interface PublicRecipeDTO extends RecipeDTO { ownerName: string; }
export interface SavedRecipeDTO { id: string; recipe: PublicRecipeDTO; savedAt: string; }
export interface ImportedLinkDTO { id: string; url: string; sourcePlatform: SourcePlatform; createdAt: string; }
export interface ListResult<T> { items: T[]; }
export interface PageResult<T> extends ListResult<T> { page: number; limit: number; total: number; }

export interface RegisterRequest { displayName: string; email: string; password: string; }
export interface LoginRequest { email: string; password: string; }
export interface RecipeInput { title: string; ingredients: string[]; instructions: string; }
export type RecipePatch = Partial<RecipeInput>;
export interface PublishRequest { caption?: string; }
export interface SaveRecipeRequest { recipeId: string; }
export interface ImportLinkRequest { url: string; }

export interface ApiSuccess<T> { data: T; }
export interface ApiErrorBody { error: { code: string; message: string; details?: { path: string; message: string }[] }; }
