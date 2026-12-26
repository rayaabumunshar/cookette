import type { SavedRecipeDTO } from '../../api/types';
import { formatDate, ingredientCount } from '../recipes/format';

/** Small grey line on a saved recipe: "3 ingredients · Saved 24 Dec 2026". */
export function savedMeta({ recipe, savedAt }: SavedRecipeDTO): string {
  const date = formatDate(savedAt);
  return [ingredientCount(recipe.ingredients.length), date && `Saved ${date}`]
    .filter(Boolean)
    .join(' · ');
}
