import { apiRequest } from './client';
import type { ImportedLinkDTO, ImportLinkRequest, ListResult } from './types';

export async function importLink(url: string): Promise<ImportedLinkDTO> {
  const body: ImportLinkRequest = { url };
  return apiRequest<ImportedLinkDTO>('/imported-links', { method: 'POST', body });
}

/** The user's own links, newest first. */
export async function listImportedLinks(): Promise<ImportedLinkDTO[]> {
  const { items } = await apiRequest<ListResult<ImportedLinkDTO>>('/imported-links');
  return items;
}
