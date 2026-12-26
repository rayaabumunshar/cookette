import { apiRequest } from './client';
import type { PageResult, PublicRecipeDTO } from './types';

/** Published recipes for moderation. Same shape as listCommunity; the server requires an ADMIN token. */
export async function listAdminRecipes(
  page: number,
  limit: number,
  q = '',
): Promise<PageResult<PublicRecipeDTO>> {
  const search = q ? `&q=${encodeURIComponent(q)}` : '';
  return apiRequest<PageResult<PublicRecipeDTO>>(
    `/admin/recipes?page=${page}&limit=${limit}${search}`,
  );
}

/** Removes a published recipe for everyone, including from Saved. */
export async function removeRecipeAsAdmin(id: string): Promise<void> {
  await apiRequest<void>(`/admin/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
