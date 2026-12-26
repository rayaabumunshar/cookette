import type {
  Page,
  PublicRecipe,
  PublishedRecipeQueries,
  Recipe,
  RecipeRepository,
} from '../types';
import { InMemoryStore, isValidId } from './InMemoryStore';

const MAX_LIMIT = 50;

function copy(recipe: Recipe): Recipe {
  return { ...recipe, ingredients: [...recipe.ingredients] };
}

/** Newer first; ids grow over time so they break ties (same as Mongo `_id: -1`). */
function newestFirst(date: (r: Recipe) => number) {
  return (a: Recipe, b: Recipe): number => {
    const diff = date(b) - date(a);
    if (diff !== 0) return diff;
    return a.id < b.id ? 1 : a.id > b.id ? -1 : 0;
  };
}

/**
 * Implements both recipe interfaces, like MongoRecipeRepository will:
 * the owner-facing RecipeRepository and the read-only PublishedRecipeQueries.
 */
export class InMemoryRecipeRepository implements RecipeRepository, PublishedRecipeQueries {
  constructor(private readonly store: InMemoryStore) {}

  // ---- RecipeRepository ----------------------------------------------------

  async create(input: {
    ownerId: string;
    title: string;
    ingredients: string[];
    instructions: string;
  }): Promise<Recipe> {
    const now = new Date();
    const row: Recipe = {
      id: this.store.nextId(),
      ownerId: input.ownerId,
      title: input.title,
      ingredients: [...input.ingredients],
      instructions: input.instructions,
      status: 'PRIVATE',
      publishedAt: null,
      caption: null,
      createdAt: now,
      updatedAt: now,
    };
    this.store.recipes.push(row);
    return copy(row);
  }

  async findById(id: string): Promise<Recipe | null> {
    const row = this.find(id);
    return row ? copy(row) : null;
  }

  async findByOwner(ownerId: string): Promise<Recipe[]> {
    return this.store.recipes
      .filter((r) => r.ownerId === ownerId)
      .sort(newestFirst((r) => r.createdAt.getTime()))
      .map(copy);
  }

  async update(
    id: string,
    changes: Partial<Pick<Recipe, 'title' | 'ingredients' | 'instructions'>>,
  ): Promise<Recipe | null> {
    const row = this.find(id);
    if (!row) return null;
    // Only these three fields can ever change here; anything else is ignored at runtime.
    if (changes.title !== undefined) row.title = changes.title;
    if (changes.ingredients !== undefined) row.ingredients = [...changes.ingredients];
    if (changes.instructions !== undefined) row.instructions = changes.instructions;
    row.updatedAt = new Date();
    return copy(row);
  }

  async markPublished(id: string, at: Date, caption?: string | null): Promise<Recipe | null> {
    const row = this.find(id);
    if (!row) return null;
    // Idempotent: the first publication wins.
    if (row.status !== 'PUBLISHED') row.caption = caption ?? null;
    row.publishedAt = row.publishedAt ?? at;
    row.status = 'PUBLISHED';
    return copy(row);
  }

  async deleteById(id: string): Promise<boolean> {
    const row = this.find(id);
    if (!row) return false;
    this.store.recipes = this.store.recipes.filter((r) => r !== row);
    return true;
  }

  // ---- PublishedRecipeQueries ---------------------------------------------

  async findPublished(query: {
    q?: string;
    page: number;
    limit: number;
  }): Promise<Page<PublicRecipe>> {
    const limit = Math.min(Math.max(1, query.limit), MAX_LIMIT);
    const page = Math.max(1, query.page);
    const q = query.q?.trim().toLowerCase();

    // A plain substring test is the same as a regex-escaped, case-insensitive match.
    const matches = this.store.recipes
      .filter((r) => r.status === 'PUBLISHED')
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.toLowerCase().includes(q)),
      )
      .sort(newestFirst((r) => (r.publishedAt ?? r.createdAt).getTime()));

    const items = matches.slice((page - 1) * limit, page * limit).map((r) => this.toPublic(r));
    return { items, page, limit, total: matches.length };
  }

  async findPublishedById(id: string): Promise<PublicRecipe | null> {
    const row = this.find(id);
    return row && row.status === 'PUBLISHED' ? this.toPublic(row) : null;
  }

  // ---- helpers -------------------------------------------------------------

  private find(id: string): Recipe | undefined {
    return isValidId(id) ? this.store.recipes.find((r) => r.id === id) : undefined;
  }

  private toPublic(recipe: Recipe): PublicRecipe {
    const owner = this.store.users.find((u) => u.id === recipe.ownerId);
    return { ...copy(recipe), ownerName: owner?.displayName ?? 'Unknown' };
  }
}
