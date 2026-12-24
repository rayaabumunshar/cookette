import { ApiError } from '../../api/client';
import { listSaved, removeSaved, saveRecipe } from '../../api/saved';
import type { SavedRecipeDTO } from '../../api/types';
import { describeApiError } from '../../utils/apiErrors';

/** Whether the recipe is in the user's collection. If that can't be loaded, false: saving still works. */
export async function isAlreadySaved(recipeId: string): Promise<boolean> {
  try {
    return (await listSaved()).some((saved) => saved.recipe.id === recipeId);
  } catch {
    return false;
  }
}

/** Saves the recipe. Resolves to null once it is in the collection, or to the message to show. */
export async function trySave(recipeId: string): Promise<string | null> {
  try {
    await saveRecipe(recipeId);
    return null;
  } catch (error) {
    // Saved earlier, for example on another phone: the user has what they wanted.
    if (error instanceof ApiError && error.code === 'ALREADY_SAVED') return null;
    return describeApiError(error, []).banner;
  }
}

/** Removes the recipe. Resolves to null once it is out of the collection, or to the message to show. */
export async function tryRemove(recipeId: string): Promise<string | null> {
  try {
    await removeSaved(recipeId);
    return null;
  } catch (error) {
    // Removed earlier, for example on another phone: the user has what they wanted.
    if (error instanceof ApiError && error.status === 404) return null;
    return describeApiError(error, []).banner;
  }
}

export function withoutSaved(list: SavedRecipeDTO[], item: SavedRecipeDTO): SavedRecipeDTO[] {
  return list.filter((saved) => saved.id !== item.id);
}

/** Puts back a recipe that could not be removed, in its old place: the list is newest save first. */
export function withSaved(list: SavedRecipeDTO[], item: SavedRecipeDTO): SavedRecipeDTO[] {
  return [...withoutSaved(list, item), item].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
