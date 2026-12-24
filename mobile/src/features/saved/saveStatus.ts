import { ApiError } from '../../api/client';
import { listSaved, saveRecipe } from '../../api/saved';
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
