import { z } from 'zod';

const RECIPE_ID_MESSAGE = 'recipeId is required.';

/** Only the shape is checked here: an id that matches no public recipe, malformed or not, is a 404. */
export const saveRecipeSchema = z.strictObject({
  recipeId: z.string(RECIPE_ID_MESSAGE).trim().min(1, RECIPE_ID_MESSAGE),
});

export type SaveRecipeInput = z.infer<typeof saveRecipeSchema>;
