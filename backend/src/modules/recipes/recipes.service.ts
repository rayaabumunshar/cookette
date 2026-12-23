import type { RecipeDTO, RecipeInput } from '../../contracts/api-types';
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
}
