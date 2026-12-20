import type { PublishedRecipeQueries, SavedRecipeRepository } from '../../repositories/types';

export class SavedService {
  constructor(
    private readonly saved: SavedRecipeRepository,
    private readonly published: PublishedRecipeQueries,
  ) {}
}
