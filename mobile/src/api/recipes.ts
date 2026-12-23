import { apiRequest } from './client';
import type { ListResult, RecipeDTO, RecipeInput } from './types';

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
