import { DuplicateKeyError } from '../types';
import type { ImportedLink, ImportedLinkRepository, SourcePlatform } from '../types';
import { InMemoryStore } from './InMemoryStore';
import type { LinkRow } from './InMemoryStore';

function toLink(row: LinkRow): ImportedLink {
  return { id: row.id, url: row.url, sourcePlatform: row.sourcePlatform, createdAt: row.createdAt };
}

export class InMemoryImportedLinkRepository implements ImportedLinkRepository {
  constructor(private readonly store: InMemoryStore) {}

  async create(input: {
    userId: string;
    url: string;
    sourcePlatform: SourcePlatform;
  }): Promise<ImportedLink> {
    // Same rule as the unique index { userId, url }: per user, not global.
    if (this.store.links.some((l) => l.userId === input.userId && l.url === input.url)) {
      throw new DuplicateKeyError('link already imported');
    }
    const row: LinkRow = {
      id: this.store.nextId(),
      userId: input.userId,
      url: input.url,
      sourcePlatform: input.sourcePlatform,
      createdAt: new Date(),
    };
    this.store.links.push(row);
    return toLink(row);
  }

  async findByUser(userId: string): Promise<ImportedLink[]> {
    return this.store.links
      .filter((l) => l.userId === userId)
      .reverse()
      .map(toLink);
  }
}
