import type {
  ImportedLinkRepository,
  PublishedRecipeQueries,
  RecipeRepository,
  SavedRecipeRepository,
  SessionRepository,
  UserRepository,
} from './types';

/**
 * The full set of repositories. Both createInMemoryRepositories() and
 * (part 2) createMongoRepositories() return this shape, so the contract tests
 * and the composition root can treat the two backends identically.
 */
export interface Repositories {
  users: UserRepository;
  sessions: SessionRepository;
  recipes: RecipeRepository;
  published: PublishedRecipeQueries;
  saved: SavedRecipeRepository;
  importedLinks: ImportedLinkRepository;
}
