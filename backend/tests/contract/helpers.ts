import type { Repositories } from '../../src/repositories/Repositories';
import type { Recipe, User } from '../../src/repositories/types';

/** Creates fresh repositories for one test. May be async (Mongo clears its DB). */
export type MakeRepos = () => Repositories | Promise<Repositories>;

/** A well-formed 24-hex id that no repository will ever have created. */
export const MISSING_ID = 'f'.repeat(24);
/** Not a valid ObjectId at all: repositories must answer null/false, never throw. */
export const INVALID_ID = 'not-an-id';

/** A fresh, valid 24-hex id, like the one a caller pre-allocates before signing a JWT. */
export function newId(): string {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

let counter = 0;

export function createUser(repos: Repositories, displayName = 'Cook'): Promise<User> {
  counter += 1;
  return repos.users.create({
    displayName,
    email: `cook${counter}@example.com`,
    passwordHash: 'hash',
  });
}

export function createRecipe(
  repos: Repositories,
  ownerId: string,
  overrides: Partial<Pick<Recipe, 'title' | 'ingredients' | 'instructions'>> = {},
): Promise<Recipe> {
  return repos.recipes.create({
    ownerId,
    title: overrides.title ?? 'Lentil Soup',
    ingredients: overrides.ingredients ?? ['lentils', 'onion'],
    instructions: overrides.instructions ?? 'Simmer everything.',
  });
}

/** Creates a recipe and publishes it at the given time. */
export async function createPublished(
  repos: Repositories,
  ownerId: string,
  at: Date,
  overrides: Partial<Pick<Recipe, 'title' | 'ingredients' | 'instructions'>> = {},
): Promise<Recipe> {
  const recipe = await createRecipe(repos, ownerId, overrides);
  const published = await repos.recipes.markPublished(recipe.id, at);
  if (!published) throw new Error('test setup: markPublished returned null');
  return published;
}
