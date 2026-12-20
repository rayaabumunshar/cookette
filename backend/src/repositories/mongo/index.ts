import type { Repositories } from '../Repositories';

// Placeholder until Sarah's COOK-34 (data layer) replaces it with the real Mongoose repositories.
// Unit tests pass in-memory repositories to buildContainer() instead.
export function createMongoRepositories(): Repositories {
  throw new Error('Mongo repositories are not implemented yet (COOK-34).');
}
