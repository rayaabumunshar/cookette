import type { RecipeDTO, RecipeInput, RecipePatch } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import type { RecipeRepository, SavedRecipeRepository } from '../../repositories/types';
import { toRecipeDTO } from './recipes.mappers';

export class RecipeService {
  constructor(
    private readonly recipes: RecipeRepository,
    private readonly saved: SavedRecipeRepository,
  ) {}

  /** The owner always comes from the signed-in user, never from the request body. New recipes are PRIVATE. */
  async create(userId: string, input: RecipeInput): Promise<RecipeDTO> {
    const recipe = await this.recipes.create({
      ownerId: userId,
      title: input.title,
      ingredients: input.ingredients,
      instructions: input.instructions,
    });
    return toRecipeDTO(recipe);
  }

  /** The caller's own recipes, newest first. Other people's recipes are never included. */
  async listOwn(userId: string): Promise<RecipeDTO[]> {
    const recipes = await this.recipes.findByOwner(userId);
    return recipes.map(toRecipeDTO);
  }

  /** One recipe of the caller. A missing (or malformed) id is 404; someone else's recipe is 403. */
  async getOwn(userId: string, recipeId: string): Promise<RecipeDTO> {
    const recipe = await this.recipes.findById(recipeId);
    if (!recipe) throw AppError.notFound('Recipe not found.');
    if (recipe.ownerId !== userId) throw AppError.forbidden('This recipe belongs to someone else.');
    return toRecipeDTO(recipe);
  }

  /**
   * Changes the text of the caller's recipe. getOwn runs first (404 / 403), so nothing is written for
   * someone else's recipe. Status and owner are never touched: a published recipe stays published.
   */
  async update(userId: string, recipeId: string, patch: RecipePatch): Promise<RecipeDTO> {
    await this.getOwn(userId, recipeId);
    const updated = await this.recipes.update(recipeId, {
      title: patch.title,
      ingredients: patch.ingredients,
      instructions: patch.instructions,
    });
    if (!updated) throw AppError.notFound('Recipe not found.');
    return toRecipeDTO(updated);
  }

  /**
   * Makes the caller's recipe visible in the community (404 / 403 first). Calling it again changes
   * nothing: it stays published with the same publishedAt and story.
   */
  async publish(userId: string, recipeId: string, caption?: string): Promise<RecipeDTO> {
    await this.getOwn(userId, recipeId);
    const published = await this.recipes.markPublished(recipeId, new Date(), caption || null);
    if (!published) throw AppError.notFound('Recipe not found.');
    return toRecipeDTO(published);
  }

  /**
   * Deletes the caller's recipe (404 / 403 first, so nothing happens to someone else's), then removes it
   * from everyone's Saved collection, so no user is left with a saved recipe that no longer exists.
   */
  async deleteOwn(userId: string, recipeId: string): Promise<void> {
    await this.getOwn(userId, recipeId);
    await this.recipes.deleteById(recipeId);
    await this.saved.deleteAllForRecipe(recipeId);
  }
}
