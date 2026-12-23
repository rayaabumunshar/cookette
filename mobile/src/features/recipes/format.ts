import type { RecipeDTO } from '../../api/types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "3 ingredients" / "1 ingredient". */
export function ingredientCount(count: number): string {
  return `${count} ${count === 1 ? 'ingredient' : 'ingredients'}`;
}

/** "23 Dec 2026", written out by hand so it reads the same on every phone. Empty for a bad date. */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Small grey line on a recipe card: ingredients and the day it was added. */
export function recipeMeta(recipe: Pick<RecipeDTO, 'ingredients' | 'createdAt'>): string {
  return [ingredientCount(recipe.ingredients.length), formatDate(recipe.createdAt)]
    .filter(Boolean)
    .join(' · ');
}

/** Text for the badge on a recipe: PRIVATE or PUBLISHED, in friendly case. */
export function statusLabel(status: RecipeDTO['status']): string {
  return status === 'PUBLISHED' ? 'Published' : 'Private';
}
