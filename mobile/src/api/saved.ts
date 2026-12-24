import { apiRequest } from './client';
import type { ListResult, SavedRecipeDTO, SaveRecipeRequest } from './types';

/**
 * Adds a public recipe to the signed-in user's Saved collection. Rejects with 409 ALREADY_SAVED when it
 * is already there and 400 CANNOT_SAVE_OWN_RECIPE for the user's own recipe.
 */
export async function saveRecipe(recipeId: string): Promise<SavedRecipeDTO> {
  const body: SaveRecipeRequest = { recipeId };
  return apiRequest<SavedRecipeDTO>('/saved-recipes', { method: 'POST', body });
}

/** The user's saved recipes, newest first. */
export async function listSaved(): Promise<SavedRecipeDTO[]> {
  const { items } = await apiRequest<ListResult<SavedRecipeDTO>>('/saved-recipes');
  return items;
}

/** Takes a recipe out of the user's Saved collection. Rejects with 404 when it is not there. */
export async function removeSaved(recipeId: string): Promise<void> {
  await apiRequest<void>(`/saved-recipes/${encodeURIComponent(recipeId)}`, { method: 'DELETE' });
}
