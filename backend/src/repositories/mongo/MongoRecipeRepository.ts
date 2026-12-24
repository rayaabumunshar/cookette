import type {
  Page,
  PublicRecipe,
  PublishedRecipeQueries,
  Recipe,
  RecipeRepository,
} from '../types';
import { ensureIndexes, RecipeModel, UserModel, type RecipeDoc, type UserDoc } from './models';
import { escapeRegex, isValidId, toObjectId } from './helpers';

const MAX_LIMIT = 50;

export function toRecipe(doc: RecipeDoc): Recipe {
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    title: doc.title,
    ingredients: [...doc.ingredients],
    instructions: doc.instructions,
    status: doc.status,
    publishedAt: doc.publishedAt ?? null,
    caption: doc.caption ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/** Attaches the owner's display name to each recipe with one query (no N+1). */
export async function withOwnerNames(docs: RecipeDoc[]): Promise<PublicRecipe[]> {
  const ownerIds = [...new Set(docs.map((d) => d.ownerId.toString()))].map(toObjectId);
  const owners = ownerIds.length
    ? await UserModel.find({ _id: { $in: ownerIds } }, { displayName: 1 }).lean<
        Pick<UserDoc, '_id' | 'displayName'>[]
      >()
    : [];
  const names = new Map(owners.map((o) => [o._id.toString(), o.displayName]));
  return docs.map((d) => ({
    ...toRecipe(d),
    ownerName: names.get(d.ownerId.toString()) ?? 'Unknown',
  }));
}

/** Implements both recipe interfaces: the owner-facing one and the read-only public queries. */
export class MongoRecipeRepository implements RecipeRepository, PublishedRecipeQueries {
  // ---- RecipeRepository ----------------------------------------------------------------------

  async create(input: {
    ownerId: string;
    title: string;
    ingredients: string[];
    instructions: string;
  }): Promise<Recipe> {
    await ensureIndexes();
    const doc = await RecipeModel.create({
      ownerId: toObjectId(input.ownerId),
      title: input.title,
      ingredients: input.ingredients,
      instructions: input.instructions,
    });
    return toRecipe(doc.toObject() as RecipeDoc);
  }

  async findById(id: string): Promise<Recipe | null> {
    if (!isValidId(id)) return null;
    const doc = await RecipeModel.findById(toObjectId(id)).lean<RecipeDoc>();
    return doc ? toRecipe(doc) : null;
  }

  async findByOwner(ownerId: string): Promise<Recipe[]> {
    if (!isValidId(ownerId)) return [];
    const docs = await RecipeModel.find({ ownerId: toObjectId(ownerId) })
      .sort({ createdAt: -1, _id: -1 })
      .lean<RecipeDoc[]>();
    return docs.map(toRecipe);
  }

  async update(
    id: string,
    changes: Partial<Pick<Recipe, 'title' | 'ingredients' | 'instructions'>>,
  ): Promise<Recipe | null> {
    if (!isValidId(id)) return null;
    // Whitelist: only these three fields can ever change here, whatever the caller passes.
    const set: Record<string, unknown> = {};
    if (changes.title !== undefined) set.title = changes.title;
    if (changes.ingredients !== undefined) set.ingredients = changes.ingredients;
    if (changes.instructions !== undefined) set.instructions = changes.instructions;

    const doc = await RecipeModel.findOneAndUpdate(
      { _id: toObjectId(id) },
      { $set: set },
      { returnDocument: 'after', runValidators: true },
    ).lean<RecipeDoc>();
    return doc ? toRecipe(doc) : null;
  }

  async markPublished(id: string, at: Date, caption?: string | null): Promise<Recipe | null> {
    if (!isValidId(id)) return null;
    // One atomic, idempotent update: the first publication wins. $literal keeps text such as "$5 cake"
    // from being read as a field name.
    const doc = await RecipeModel.findOneAndUpdate(
      { _id: toObjectId(id) },
      [
        {
          $set: {
            status: 'PUBLISHED',
            publishedAt: { $ifNull: ['$publishedAt', at] },
            caption: {
              $cond: [
                { $eq: ['$status', 'PUBLISHED'] },
                { $ifNull: ['$caption', null] },
                { $literal: caption ?? null },
              ],
            },
          },
        },
      ],
      { returnDocument: 'after', updatePipeline: true },
    ).lean<RecipeDoc>();
    return doc ? toRecipe(doc) : null;
  }

  async deleteById(id: string): Promise<boolean> {
    if (!isValidId(id)) return false;
    const result = await RecipeModel.deleteOne({ _id: toObjectId(id) });
    return result.deletedCount > 0;
  }

  // ---- PublishedRecipeQueries ----------------------------------------------------------------
  // Every query here filters on status PUBLISHED, so a PRIVATE recipe can never be returned.

  async findPublished(query: {
    q?: string;
    page: number;
    limit: number;
  }): Promise<Page<PublicRecipe>> {
    const limit = Math.min(Math.max(1, query.limit), MAX_LIMIT);
    const page = Math.max(1, query.page);
    const q = query.q?.trim();

    const filter: Record<string, unknown> = { status: 'PUBLISHED' };
    if (q) {
      const pattern = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: pattern }, { ingredients: pattern }];
    }

    const [docs, total] = await Promise.all([
      RecipeModel.find(filter)
        .sort({ publishedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<RecipeDoc[]>(),
      RecipeModel.countDocuments(filter),
    ]);
    return { items: await withOwnerNames(docs), page, limit, total };
  }

  async findPublishedById(id: string): Promise<PublicRecipe | null> {
    if (!isValidId(id)) return null;
    const doc = await RecipeModel.findOne({
      _id: toObjectId(id),
      status: 'PUBLISHED',
    }).lean<RecipeDoc>();
    if (!doc) return null;
    const [recipe] = await withOwnerNames([doc]);
    return recipe ?? null;
  }
}
