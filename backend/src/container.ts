import { loadEnv, type Env } from './config/env';
import { AdminService } from './modules/admin/admin.service';
import { AuthService } from './modules/auth/auth.service';
import { CommunityService } from './modules/community/community.service';
import { ImportService } from './modules/imports/imports.service';
import { RecipeService } from './modules/recipes/recipes.service';
import { SavedService } from './modules/saved/saved.service';
import { createMongoRepositories } from './repositories/mongo';
import type { Repositories } from './repositories/Repositories';

export interface Container {
  authService: AuthService;
  recipeService: RecipeService;
  communityService: CommunityService;
  savedService: SavedService;
  importService: ImportService;
  adminService: AdminService;
  repos: Repositories;
  env: Env;
}

/** Composition root: the only place that knows which concrete repositories the services receive. */
export function buildContainer(
  repos: Repositories = createMongoRepositories(),
  env: Env = loadEnv(),
): Container {
  return {
    authService: new AuthService(repos.users, repos.sessions, env),
    recipeService: new RecipeService(repos.recipes, repos.saved),
    communityService: new CommunityService(repos.published),
    savedService: new SavedService(repos.saved, repos.published),
    importService: new ImportService(repos.importedLinks),
    adminService: new AdminService(repos.published, repos.recipes, repos.saved),
    repos,
    env,
  };
}
