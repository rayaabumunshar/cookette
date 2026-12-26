import type { RecipeDTO } from '../../contracts/api-types';
import type { Recipe } from '../../repositories/types';

/** Public shape of a recipe: dates become ISO strings, and the list is copied so callers cannot mutate storage. */
export function toRecipeDTO(recipe: Recipe): RecipeDTO {
  return {
    id: recipe.id,
    ownerId: recipe.ownerId,
    title: recipe.title,
    ingredients: [...recipe.ingredients],
    instructions: recipe.instructions,
    status: recipe.status,
    publishedAt: recipe.publishedAt ? recipe.publishedAt.toISOString() : null,
    caption: recipe.caption,
    createdAt: recipe.createdAt.toISOString(),
    updatedAt: recipe.updatedAt.toISOString(),
  };
}
