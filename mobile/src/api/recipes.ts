import { apiRequest } from './client';
import type { ListResult, RecipeDTO, RecipeInput, RecipePatch } from './types';

/** Creates a personal recipe. The server makes it PRIVATE and owned by the signed-in user. */
export async function createRecipe(input: RecipeInput): Promise<RecipeDTO> {
  return apiRequest<RecipeDTO>('/recipes', { method: 'POST', body: input });
}

/** The signed-in user's own recipes (newest first). */
export async function listRecipes(): Promise<RecipeDTO[]> {
  const result = await apiRequest<ListResult<RecipeDTO>>('/recipes');
  return result.items;
}

/** One of the signed-in user's recipes. Rejects with 404 (unknown id) or 403 (someone else's). */
export async function getRecipe(id: string): Promise<RecipeDTO> {
  return apiRequest<RecipeDTO>(`/recipes/${encodeURIComponent(id)}`);
}

/** Changes the text of one of your recipes and returns the new version. */
export async function updateRecipe(id: string, patch: RecipePatch): Promise<RecipeDTO> {
  return apiRequest<RecipeDTO>(`/recipes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patch,
  });
}

/** Deletes one of your recipes for good. The server also removes it from everyone's Saved. */
export async function deleteRecipe(id: string): Promise<void> {
  await apiRequest<void>(`/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/**
 * Shares one of your recipes with the community, optionally with a few words about it. Publishing an
 * already published recipe changes nothing.
 */
export async function publishRecipe(id: string, caption = ''): Promise<RecipeDTO> {
  const story = caption.trim();
  return apiRequest<RecipeDTO>(`/recipes/${encodeURIComponent(id)}/publish`, {
    method: 'PATCH',
    body: story ? { caption: story } : undefined,
  });
}
