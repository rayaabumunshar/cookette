import { DuplicateKeyError } from '../types';
import type { PublicRecipe, SavedRecipe, SavedRecipeRepository } from '../types';
import { InMemoryStore, isValidId } from './InMemoryStore';

export class InMemorySavedRecipeRepository implements SavedRecipeRepository {
  constructor(private readonly store: InMemoryStore) {}

  async save(userId: string, recipeId: string): Promise<SavedRecipe> {
    // Same rule as the unique index { userId, recipeId }.
    if (this.store.saved.some((s) => s.userId === userId && s.recipeId === recipeId)) {
      throw new DuplicateKeyError('recipe already saved');
    }
    const recipe = this.populate(recipeId);
    if (!recipe) {
      // Callers (SavedService) check the recipe first; a save needs something to populate.
      throw new Error(`Cannot save unknown recipe ${recipeId}`);
    }
    const row = { id: this.store.nextId(), userId, recipeId, savedAt: new Date() };
    this.store.saved.push(row);
    return { id: row.id, recipe, savedAt: row.savedAt };
  }

  async findByUser(userId: string): Promise<SavedRecipe[]> {
    const result: SavedRecipe[] = [];
    // Newest first: rows are appended over time, so walk backwards.
    for (const row of [...this.store.saved].reverse()) {
      if (row.userId !== userId) continue;
      const recipe = this.populate(row.recipeId);
      if (recipe) result.push({ id: row.id, recipe, savedAt: row.savedAt });
    }
    return result;
  }

  async remove(userId: string, recipeId: string): Promise<boolean> {
    if (!isValidId(recipeId)) return false;
    const before = this.store.saved.length;
    this.store.saved = this.store.saved.filter(
      (s) => !(s.userId === userId && s.recipeId === recipeId),
    );
    return this.store.saved.length < before;
  }

  async deleteAllForRecipe(recipeId: string): Promise<number> {
    const before = this.store.saved.length;
    this.store.saved = this.store.saved.filter((s) => s.recipeId !== recipeId);
    return before - this.store.saved.length;
  }

  private populate(recipeId: string): PublicRecipe | null {
    const recipe = isValidId(recipeId)
      ? this.store.recipes.find((r) => r.id === recipeId)
      : undefined;
    if (!recipe) return null;
    const owner = this.store.users.find((u) => u.id === recipe.ownerId);
    return {
      ...recipe,
      ingredients: [...recipe.ingredients],
      ownerName: owner?.displayName ?? 'Unknown',
    };
  }
}
