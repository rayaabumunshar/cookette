import type { PageResult, PublicRecipeDTO } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import type { PublishedRecipeQueries } from '../../repositories/types';
import { toPublicRecipeDTO } from './community.mappers';
import type { ListQuery } from './community.schemas';

/**
 * The public side of recipes. It only ever talks to PublishedRecipeQueries, so it has no way to
 * reach a PRIVATE recipe.
 */
export class CommunityService {
  constructor(private readonly published: PublishedRecipeQueries) {}

  /** One page of published recipes, newest publication first. */
  async list(query: ListQuery): Promise<PageResult<PublicRecipeDTO>> {
    const result = await this.published.findPublished(query);
    return { ...result, items: result.items.map(toPublicRecipeDTO) };
  }

  /** A private, missing or malformed id all look the same: 404. */
  async get(recipeId: string): Promise<PublicRecipeDTO> {
    const recipe = await this.published.findPublishedById(recipeId);
    if (!recipe) throw AppError.notFound('Recipe not found.');
    return toPublicRecipeDTO(recipe);
  }
}
