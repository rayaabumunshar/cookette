import type { ImportedLinkRepository } from '../../repositories/types';

export class ImportService {
  constructor(private readonly links: ImportedLinkRepository) {}
}
