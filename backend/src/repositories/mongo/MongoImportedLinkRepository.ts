import type { ImportedLink, ImportedLinkRepository, SourcePlatform } from '../types';
import { ensureIndexes, ImportedLinkModel, type ImportedLinkDoc } from './models';
import { isValidId, mapDuplicateKey, toObjectId } from './helpers';

function toLink(doc: ImportedLinkDoc): ImportedLink {
  return {
    id: doc._id.toString(),
    url: doc.url,
    sourcePlatform: doc.sourcePlatform,
    createdAt: doc.createdAt,
  };
}

export class MongoImportedLinkRepository implements ImportedLinkRepository {
  async create(input: {
    userId: string;
    url: string;
    sourcePlatform: SourcePlatform;
  }): Promise<ImportedLink> {
    await ensureIndexes();
    // The unique index { userId, url } is per user: two users may import the same URL.
    const doc = await mapDuplicateKey(
      () =>
        ImportedLinkModel.create({
          userId: toObjectId(input.userId),
          url: input.url,
          sourcePlatform: input.sourcePlatform,
        }),
      'link already imported',
    );
    return toLink(doc.toObject() as ImportedLinkDoc);
  }

  async findByUser(userId: string): Promise<ImportedLink[]> {
    if (!isValidId(userId)) return [];
    const docs = await ImportedLinkModel.find({ userId: toObjectId(userId) })
      .sort({ _id: -1 })
      .lean<ImportedLinkDoc[]>();
    return docs.map(toLink);
  }
}
