import type { SavedRecipe, SavedRecipeRepository } from '../types';
import {
  ensureIndexes,
  RecipeModel,
  SavedRecipeModel,
  type RecipeDoc,
  type SavedRecipeDoc,
} from './models';
import { isValidId, mapDuplicateKey, toObjectId } from './helpers';
import { withOwnerNames } from './MongoRecipeRepository';

export class MongoSavedRecipeRepository implements SavedRecipeRepository {
  async save(userId: string, recipeId: string): Promise<SavedRecipe> {
    if (!isValidId(userId) || !isValidId(recipeId)) {
      throw new Error(`Cannot save recipe ${recipeId} for user ${userId}: invalid id`);
    }
    await ensureIndexes();
    const recipeDoc = await RecipeModel.findById(toObjectId(recipeId)).lean<RecipeDoc>();
    if (!recipeDoc) {
      // Callers (SavedService) check the recipe first; a save needs something to return.
      throw new Error(`Cannot save unknown recipe ${recipeId}`);
    }
    // The unique index { userId, recipeId } is what makes a second save a DuplicateKeyError.
    const saved = await mapDuplicateKey(
      () =>
        SavedRecipeModel.create({
          userId: toObjectId(userId),
          recipeId: toObjectId(recipeId),
        }),
      'recipe already saved',
    );
    const [recipe] = await withOwnerNames([recipeDoc]);
    return { id: saved._id.toString(), recipe: recipe!, savedAt: saved.savedAt };
  }

  async findByUser(userId: string): Promise<SavedRecipe[]> {
    if (!isValidId(userId)) return [];
    const rows = await SavedRecipeModel.find({ userId: toObjectId(userId) })
      .sort({ _id: -1 })
      .lean<SavedRecipeDoc[]>();
    if (rows.length === 0) return [];

    const recipeDocs = await RecipeModel.find({
      _id: { $in: rows.map((r) => r.recipeId) },
    }).lean<RecipeDoc[]>();
    const recipes = new Map(
      (await withOwnerNames(recipeDocs)).map((recipe) => [recipe.id, recipe]),
    );

    const result: SavedRecipe[] = [];
    for (const row of rows) {
      const recipe = recipes.get(row.recipeId.toString());
      if (recipe) result.push({ id: row._id.toString(), recipe, savedAt: row.savedAt });
    }
    return result;
  }

  async remove(userId: string, recipeId: string): Promise<boolean> {
    if (!isValidId(userId) || !isValidId(recipeId)) return false;
    const result = await SavedRecipeModel.deleteOne({
      userId: toObjectId(userId),
      recipeId: toObjectId(recipeId),
    });
    return result.deletedCount > 0;
  }

  async deleteAllForRecipe(recipeId: string): Promise<number> {
    if (!isValidId(recipeId)) return 0;
    const result = await SavedRecipeModel.deleteMany({ recipeId: toObjectId(recipeId) });
    return result.deletedCount;
  }
}
