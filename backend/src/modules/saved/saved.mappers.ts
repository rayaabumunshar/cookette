import type { SavedRecipeDTO } from '../../contracts/api-types';
import type { SavedRecipe } from '../../repositories/types';
import { toPublicRecipeDTO } from '../community/community.mappers';

export function toSavedRecipeDTO(saved: SavedRecipe): SavedRecipeDTO {
  return {
    id: saved.id,
    recipe: toPublicRecipeDTO(saved.recipe),
    savedAt: saved.savedAt.toISOString(),
  };
}
