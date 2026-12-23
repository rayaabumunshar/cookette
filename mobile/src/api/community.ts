import { apiRequest } from './client';
import type { PageResult, PublicRecipeDTO } from './types';

/** One page of published recipes, newest first. Public: no token is sent. */
export async function listCommunity(
  page: number,
  limit: number,
): Promise<PageResult<PublicRecipeDTO>> {
  return apiRequest<PageResult<PublicRecipeDTO>>(`/community/recipes?page=${page}&limit=${limit}`, {
    auth: false,
  });
}

/** One published recipe. Rejects with 404 when it does not exist or is private. */
export async function getCommunityRecipe(id: string): Promise<PublicRecipeDTO> {
  return apiRequest<PublicRecipeDTO>(`/community/recipes/${encodeURIComponent(id)}`, {
    auth: false,
  });
}
