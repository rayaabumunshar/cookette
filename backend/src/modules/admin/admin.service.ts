import type {
  PublishedRecipeQueries,
  RecipeRepository,
  SavedRecipeRepository,
} from '../../repositories/types';

export class AdminService {
  constructor(
    private readonly published: PublishedRecipeQueries,
    private readonly recipes: RecipeRepository,
    private readonly saved: SavedRecipeRepository,
  ) {}
}
