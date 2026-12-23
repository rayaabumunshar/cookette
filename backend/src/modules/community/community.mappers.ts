import type { PublicRecipeDTO } from '../../contracts/api-types';
import type { PublicRecipe } from '../../repositories/types';
import { toRecipeDTO } from '../recipes/recipes.mappers';

/** What anyone may see of a published recipe: the recipe plus its author's display name (never email). */
export function toPublicRecipeDTO(recipe: PublicRecipe): PublicRecipeDTO {
  return { ...toRecipeDTO(recipe), ownerName: recipe.ownerName };
}
