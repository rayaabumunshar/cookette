import type { Repositories } from '../Repositories';
import { InMemoryImportedLinkRepository } from './InMemoryImportedLinkRepository';
import { InMemoryRecipeRepository } from './InMemoryRecipeRepository';
import { InMemorySavedRecipeRepository } from './InMemorySavedRecipeRepository';
import { InMemorySessionRepository } from './InMemorySessionRepository';
import { InMemoryStore } from './InMemoryStore';
import { InMemoryUserRepository } from './InMemoryUserRepository';

export { InMemoryImportedLinkRepository } from './InMemoryImportedLinkRepository';
export { InMemoryRecipeRepository } from './InMemoryRecipeRepository';
export { InMemorySavedRecipeRepository } from './InMemorySavedRecipeRepository';
export { InMemorySessionRepository } from './InMemorySessionRepository';
export { InMemoryStore } from './InMemoryStore';
export { InMemoryUserRepository } from './InMemoryUserRepository';

/** A fresh, empty set of repositories that all share one in-memory store. */
export function createInMemoryRepositories(): Repositories {
  const store = new InMemoryStore();
  const recipes = new InMemoryRecipeRepository(store);
  return {
    users: new InMemoryUserRepository(store),
    sessions: new InMemorySessionRepository(store),
    recipes,
    published: recipes, // one class implements both recipe interfaces
    saved: new InMemorySavedRecipeRepository(store),
    importedLinks: new InMemoryImportedLinkRepository(store),
  };
}
