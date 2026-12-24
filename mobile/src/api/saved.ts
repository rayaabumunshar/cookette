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
