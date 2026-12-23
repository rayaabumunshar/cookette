import { apiRequest } from './client';
import type { RecipeDTO, RecipeInput } from './types';

/** Creates a personal recipe. The server makes it PRIVATE and owned by the signed-in user. */
export async function createRecipe(input: RecipeInput): Promise<RecipeDTO> {
  return apiRequest<RecipeDTO>('/recipes', { method: 'POST', body: input });
}
