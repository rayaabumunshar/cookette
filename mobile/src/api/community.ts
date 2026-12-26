import { apiRequest } from './client';
import type { PageResult, PublicRecipeDTO } from './types';

/**
 * One page of published recipes, newest first. With `q`, only those whose title or an ingredient
 * contains it. Public: no token is sent.
 */
export async function listCommunity(
  page: number,
  limit: number,
  q = '',
): Promise<PageResult<PublicRecipeDTO>> {
  const search = q ? `&q=${encodeURIComponent(q)}` : '';
  return apiRequest<PageResult<PublicRecipeDTO>>(
    `/community/recipes?page=${page}&limit=${limit}${search}`,
    { auth: false },
  );
}

/** One published recipe. Rejects with 404 when it does not exist or is private. */
export async function getCommunityRecipe(id: string): Promise<PublicRecipeDTO> {
  return apiRequest<PublicRecipeDTO>(`/community/recipes/${encodeURIComponent(id)}`, {
    auth: false,
  });
}
