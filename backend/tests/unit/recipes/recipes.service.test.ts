import { RecipeService } from '../../../src/modules/recipes/recipes.service';
import { createInMemoryRepositories } from '../../../src/repositories/memory';

const input = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};

function setup() {
  const repos = createInMemoryRepositories();
  const service = new RecipeService(repos.recipes, repos.saved);
  return { repos, service };
}

describe('RecipeService.create', () => {
  it('creates a PRIVATE, unpublished recipe owned by the caller', async () => {
    const { service } = setup();
    const recipe = await service.create('u'.repeat(24), input);

    expect(recipe.ownerId).toBe('u'.repeat(24));
    expect(recipe.status).toBe('PRIVATE');
    expect(recipe.publishedAt).toBeNull();
    expect(recipe).toMatchObject(input);
  });

  it('returns ISO date strings and a fresh id', async () => {
    const { service } = setup();
    const recipe = await service.create('u'.repeat(24), input);

    expect(recipe.id).toEqual(expect.any(String));
    expect(new Date(recipe.createdAt).toISOString()).toBe(recipe.createdAt);
    expect(new Date(recipe.updatedAt).toISOString()).toBe(recipe.updatedAt);
  });

  it('stores the recipe so the owner can find it', async () => {
    const { repos, service } = setup();
    const recipe = await service.create('u'.repeat(24), input);

    const stored = await repos.recipes.findByOwner('u'.repeat(24));
    expect(stored.map((r) => r.id)).toEqual([recipe.id]);
  });

  it('never shows the recipe in the published queries', async () => {
    const { repos, service } = setup();
    const recipe = await service.create('u'.repeat(24), input);

    expect(await repos.published.findPublishedById(recipe.id)).toBeNull();
    expect((await repos.published.findPublished({ page: 1, limit: 50 })).items).toHaveLength(0);
  });

  it('does not share the ingredients list with the stored recipe', async () => {
    const { repos, service } = setup();
    const recipe = await service.create('u'.repeat(24), input);
    recipe.ingredients.push('changed after the fact');

    const stored = await repos.recipes.findById(recipe.id);
    expect(stored?.ingredients).toEqual(input.ingredients);
  });
});
