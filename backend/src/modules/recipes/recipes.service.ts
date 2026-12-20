import type { RecipeRepository, SavedRecipeRepository } from '../../repositories/types';

export class RecipeService {
  constructor(
    private readonly recipes: RecipeRepository,
    private readonly saved: SavedRecipeRepository,
  ) {}
}
