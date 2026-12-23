import type { ImportedLinkDTO, ListResult } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import { DuplicateKeyError, type ImportedLinkRepository } from '../../repositories/types';
import { toImportedLinkDTO } from './imports.mappers';
import { detectPlatform } from './platform';

export class ImportService {
  constructor(private readonly links: ImportedLinkRepository) {}

  /** Saves a link to the user's collection. The url is already validated (importLinkSchema). */
  async importLink(userId: string, url: string): Promise<ImportedLinkDTO> {
    try {
      const link = await this.links.create({ userId, url, sourcePlatform: detectPlatform(url) });
      return toImportedLinkDTO(link);
    } catch (error) {
      // The unique index on { userId, url } decides, so two simultaneous imports cannot both succeed.
      if (error instanceof DuplicateKeyError) {
        throw AppError.conflict('LINK_ALREADY_IMPORTED', 'You already saved this link.');
      }
      throw error;
    }
  }

  /** The user's own links, newest first. */
  async listLinks(userId: string): Promise<ListResult<ImportedLinkDTO>> {
    const links = await this.links.findByUser(userId);
    return { items: links.map(toImportedLinkDTO) };
  }
}
