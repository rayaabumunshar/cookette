import { z } from 'zod';

const TITLE_MESSAGE = 'Title is required (max 100 characters).';
const INGREDIENTS_MESSAGE = 'Add at least one ingredient.';
const INGREDIENTS_TOO_MANY_MESSAGE = 'Use at most 50 ingredients.';
const INGREDIENT_LENGTH_MESSAGE = 'Each ingredient must be 200 characters or fewer.';
const INSTRUCTIONS_MESSAGE = 'Instructions are required.';
const INSTRUCTIONS_TOO_LONG_MESSAGE = 'Instructions must be 5000 characters or fewer.';

/**
 * Strict: unknown keys (for example `status` or `ownerId`) are rejected, so a client can never
 * create an already-published recipe or one that belongs to someone else.
 * Ingredient problems are all reported on the `ingredients` field, which is what the form shows.
 */
export const recipeInputSchema = z.strictObject({
  title: z.string(TITLE_MESSAGE).trim().min(1, TITLE_MESSAGE).max(100, TITLE_MESSAGE),
  ingredients: z
    .array(z.string(INGREDIENT_LENGTH_MESSAGE), INGREDIENTS_MESSAGE)
    .min(1, INGREDIENTS_MESSAGE)
    .max(50, INGREDIENTS_TOO_MANY_MESSAGE)
    .transform((items) => items.map((item) => item.trim()))
    .refine((items) => items.every((item) => item.length >= 1 && item.length <= 200), {
      message: INGREDIENT_LENGTH_MESSAGE,
    }),
  instructions: z
    .string(INSTRUCTIONS_MESSAGE)
    .trim()
    .min(1, INSTRUCTIONS_MESSAGE)
    .max(5000, INSTRUCTIONS_TOO_LONG_MESSAGE),
});

export type RecipeInputParsed = z.infer<typeof recipeInputSchema>;

/**
 * Edit: the same rules as create, each field optional, but at least one must be sent.
 * Still strict, so `status`, `ownerId` and friends are rejected here too.
 */
export const recipePatchSchema = recipeInputSchema
  .partial()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: 'Send at least one of title, ingredients or instructions.',
  });

export type RecipePatchParsed = z.infer<typeof recipePatchSchema>;

const CAPTION_MESSAGE = 'Your story must be 500 characters or fewer.';

/** Publish: the body is optional. A blank story means no story. Other keys are rejected. */
export const publishSchema = z.preprocess(
  (body) => body ?? {},
  z.strictObject({
    caption: z.string(CAPTION_MESSAGE).trim().max(500, CAPTION_MESSAGE).optional(),
  }),
);

export type PublishParsed = z.infer<typeof publishSchema>;
