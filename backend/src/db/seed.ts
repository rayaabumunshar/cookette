import bcrypt from 'bcryptjs';
import type { Repositories } from '../repositories/Repositories';
import { DuplicateKeyError } from '../repositories/types';
import type { SourcePlatform } from '../repositories/types';

/** Demo data for development and demos only. The CLI runs this just when SEED_DEMO_DATA=true. */

interface DemoRecipe {
  title: string;
  ingredients: string[];
  instructions: string;
  published: boolean;
}

interface DemoUser {
  displayName: string;
  email: string;
  recipes: DemoRecipe[];
}

export const DEMO_USERS: DemoUser[] = [
  {
    displayName: 'Maya Demo',
    email: 'maya.demo@example.com',
    recipes: [
      {
        title: 'Lentil Soup',
        ingredients: ['red lentils', 'onion', 'cumin', 'lemon'],
        instructions:
          'Sauté the onion, add lentils, cumin and water, simmer 25 minutes, finish with lemon.',
        published: true,
      },
      {
        title: 'Halloumi Salad',
        ingredients: ['halloumi', 'cucumber', 'mint', 'olive oil'],
        instructions:
          'Grill the halloumi, toss with chopped cucumber and mint, dress with olive oil.',
        published: true,
      },
      {
        title: 'Secret Family Cake',
        ingredients: ['flour', 'sugar', 'eggs', 'butter'],
        instructions:
          'Private draft: cream butter and sugar, fold in eggs and flour, bake 35 minutes.',
        published: false,
      },
    ],
  },
  {
    displayName: 'Lina Demo',
    email: 'lina.demo@example.com',
    recipes: [
      {
        title: 'Rose Water Cupcakes',
        ingredients: ['flour', 'rose water', 'sugar', 'eggs'],
        instructions: 'Mix the batter, add rose water, bake 20 minutes and frost once cool.',
        published: true,
      },
      {
        title: 'Garlic Flatbread',
        ingredients: ['flour', 'yogurt', 'garlic', 'parsley'],
        instructions:
          'Knead flour and yogurt, roll thin, cook in a hot pan and brush with garlic butter.',
        published: false,
      },
    ],
  },
  { displayName: 'Omar Demo', email: 'omar.demo@example.com', recipes: [] },
];

export const DEMO_LINKS: { email: string; url: string; sourcePlatform: SourcePlatform }[] = [
  {
    email: 'omar.demo@example.com',
    url: 'https://www.tiktok.com/@demo/video/1',
    sourcePlatform: 'TIKTOK',
  },
  {
    email: 'omar.demo@example.com',
    url: 'https://www.instagram.com/p/demo1/',
    sourcePlatform: 'INSTAGRAM',
  },
  {
    email: 'lina.demo@example.com',
    url: 'https://www.youtube.com/watch?v=demo1',
    sourcePlatform: 'YOUTUBE',
  },
];

export interface SeedReport {
  users: number;
  recipes: number;
  saved: number;
  links: number;
}

export class SeedError extends Error {}

/**
 * Idempotent: every record is looked up (or protected by a unique index) before it is created,
 * so running the seed twice, or on top of real data, never creates duplicates and never changes
 * or deletes anything that already exists. The report counts only what this run created.
 */
export async function seedDemoData(
  repos: Repositories,
  options: { password: string | undefined; bcryptRounds: number },
): Promise<SeedReport> {
  if (!options.password || options.password.length < 8) {
    throw new SeedError(
      'SEED_DEMO_PASSWORD (at least 8 characters) is required to seed demo users.',
    );
  }
  const passwordHash = await bcrypt.hash(options.password, options.bcryptRounds);
  const report: SeedReport = { users: 0, recipes: 0, saved: 0, links: 0 };

  const userIds = new Map<string, string>();
  for (const demo of DEMO_USERS) {
    const existing = await repos.users.findByEmailWithHash(demo.email);
    if (existing) {
      userIds.set(demo.email, existing.id);
      continue;
    }
    const created = await repos.users.create({
      displayName: demo.displayName,
      email: demo.email,
      passwordHash,
    });
    userIds.set(demo.email, created.id);
    report.users += 1;
  }

  const published = new Map<string, string>(); // recipe title -> id, for the saved recipes below
  for (const demo of DEMO_USERS) {
    const ownerId = userIds.get(demo.email)!;
    const owned = await repos.recipes.findByOwner(ownerId);
    for (const recipe of demo.recipes) {
      let row = owned.find((r) => r.title === recipe.title);
      if (!row) {
        row = await repos.recipes.create({
          ownerId,
          title: recipe.title,
          ingredients: recipe.ingredients,
          instructions: recipe.instructions,
        });
        report.recipes += 1;
      }
      if (recipe.published) {
        await repos.recipes.markPublished(row.id, new Date()); // idempotent: first date wins
        published.set(recipe.title, row.id);
      }
    }
  }

  const lina = userIds.get('lina.demo@example.com')!;
  for (const title of ['Lentil Soup', 'Halloumi Salad']) {
    const recipeId = published.get(title);
    if (!recipeId) continue;
    try {
      await repos.saved.save(lina, recipeId);
      report.saved += 1;
    } catch (error) {
      if (!(error instanceof DuplicateKeyError)) throw error;
    }
  }

  for (const link of DEMO_LINKS) {
    try {
      await repos.importedLinks.create({
        userId: userIds.get(link.email)!,
        url: link.url,
        sourcePlatform: link.sourcePlatform,
      });
      report.links += 1;
    } catch (error) {
      if (!(error instanceof DuplicateKeyError)) throw error;
    }
  }
  return report;
}
