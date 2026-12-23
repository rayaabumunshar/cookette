import type { RecipeDTO, RecipeInput } from '../../contracts/api-types';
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
}
