import type { PageResult, PublicRecipeDTO } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import type {
  PublishedRecipeQueries,
  RecipeRepository,
  SavedRecipeRepository,
} from '../../repositories/types';
import { toPublicRecipeDTO } from '../community/community.mappers';
import type { ListQuery } from '../community/community.schemas';

export class AdminService {
  constructor(
    private readonly published: PublishedRecipeQueries,
    private readonly recipes: RecipeRepository,
    private readonly saved: SavedRecipeRepository,
  ) {}

  async list(query: ListQuery): Promise<PageResult<PublicRecipeDTO>> {
    const result = await this.published.findPublished(query);
    return { ...result, items: result.items.map(toPublicRecipeDTO) };
  }

  /** Only published recipes can be moderated, so a private one answers 404 like a missing one. */
  async remove(recipeId: string): Promise<void> {
    if (!(await this.published.findPublishedById(recipeId))) {
      throw AppError.notFound('Recipe not found.');
    }
    await this.recipes.deleteById(recipeId);
    await this.saved.deleteAllForRecipe(recipeId);
  }
}
