import type { ImportedLinkDTO } from '../../contracts/api-types';
import type { ImportedLink } from '../../repositories/types';

export function toImportedLinkDTO(link: ImportedLink): ImportedLinkDTO {
  return {
    id: link.id,
    url: link.url,
    sourcePlatform: link.sourcePlatform,
    createdAt: link.createdAt.toISOString(),
  };
}
