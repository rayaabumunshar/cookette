import type { Repositories } from '../Repositories';
import { MongoImportedLinkRepository } from './MongoImportedLinkRepository';
import { MongoRecipeRepository } from './MongoRecipeRepository';
import { MongoSavedRecipeRepository } from './MongoSavedRecipeRepository';
import { MongoSessionRepository } from './MongoSessionRepository';
import { MongoUserRepository } from './MongoUserRepository';

export { MongoImportedLinkRepository } from './MongoImportedLinkRepository';
export { MongoRecipeRepository } from './MongoRecipeRepository';
export { MongoSavedRecipeRepository } from './MongoSavedRecipeRepository';
export { MongoSessionRepository } from './MongoSessionRepository';
export { MongoUserRepository } from './MongoUserRepository';
export { ensureIndexes } from './models';

/**
 * The real, MongoDB-backed repositories. They use the shared Mongoose connection, so
 * connectDatabase() (src/db/connect.ts) must have run first.
 */
export function createMongoRepositories(): Repositories {
  const recipes = new MongoRecipeRepository();
  return {
    users: new MongoUserRepository(),
    sessions: new MongoSessionRepository(),
    recipes,
    published: recipes, // one class implements both recipe interfaces
    saved: new MongoSavedRecipeRepository(),
    importedLinks: new MongoImportedLinkRepository(),
  };
}
