import type { ListResult, SavedRecipeDTO } from '../../contracts/api-types';
import { AppError } from '../../http/errors';
import {
  DuplicateKeyError,
  type PublishedRecipeQueries,
  type SavedRecipeRepository,
} from '../../repositories/types';
import { toSavedRecipeDTO } from './saved.mappers';

export class SavedService {
  constructor(
    private readonly saved: SavedRecipeRepository,
    private readonly published: PublishedRecipeQueries,
  ) {}

  /** Adds someone else's published recipe to the user's collection. The recipe itself never changes. */
  async save(userId: string, recipeId: string): Promise<SavedRecipeDTO> {
    // A private recipe looks the same as a missing one, even to its owner.
    const recipe = await this.published.findPublishedById(recipeId);
    if (!recipe) throw AppError.notFound('Recipe not found.');
    if (recipe.ownerId === userId) {
      throw AppError.badRequest('CANNOT_SAVE_OWN_RECIPE', "You can't save your own recipe.");
    }

    try {
      return toSavedRecipeDTO(await this.saved.save(userId, recipe.id));
    } catch (error) {
      // The unique index on { userId, recipeId } decides, so two simultaneous saves cannot both succeed.
      if (error instanceof DuplicateKeyError) {
        throw AppError.conflict(
          'ALREADY_SAVED',
          'This recipe is already in your Saved collection.',
        );
      }
      throw error;
    }
  }

  /** The user's own saved recipes, newest first. */
  async list(userId: string): Promise<ListResult<SavedRecipeDTO>> {
    const saved = await this.saved.findByUser(userId);
    return { items: saved.map(toSavedRecipeDTO) };
  }

  /** Takes a recipe out of the user's own collection. The recipe itself stays in the community. */
  async remove(userId: string, recipeId: string): Promise<void> {
    if (!(await this.saved.remove(userId, recipeId))) {
      throw AppError.notFound('This recipe is not in your Saved collection.');
    }
  }
}
