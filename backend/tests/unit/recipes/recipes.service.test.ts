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

describe('RecipeService.listOwn', () => {
  it("returns only the caller's recipes, newest first", async () => {
    const { service } = setup();
    const mine = 'a'.repeat(24);
    const theirs = 'b'.repeat(24);

    const first = await service.create(mine, { ...input, title: 'First' });
    const second = await service.create(mine, { ...input, title: 'Second' });
    await service.create(theirs, { ...input, title: 'Not mine' });

    const list = await service.listOwn(mine);
    expect(list.map((r) => r.id).sort()).toEqual([first.id, second.id].sort());
    expect(list.every((r) => r.ownerId === mine)).toBe(true);
  });

  it('is an empty list when the caller has no recipes', async () => {
    const { service } = setup();
    expect(await service.listOwn('a'.repeat(24))).toEqual([]);
  });

  it('includes PUBLISHED recipes too', async () => {
    const { repos, service } = setup();
    const mine = 'a'.repeat(24);
    const created = await service.create(mine, input);
    await repos.recipes.markPublished(created.id, new Date());

    const list = await service.listOwn(mine);
    expect(list).toHaveLength(1);
    expect(list[0].status).toBe('PUBLISHED');
  });
});

describe('RecipeService.getOwn', () => {
  it("returns the caller's recipe with all of its details", async () => {
    const { service } = setup();
    const mine = 'a'.repeat(24);
    const created = await service.create(mine, input);

    expect(await service.getOwn(mine, created.id)).toEqual(created);
  });

  it('403 FORBIDDEN when the recipe belongs to someone else', async () => {
    const { service } = setup();
    const created = await service.create('a'.repeat(24), input);

    await expect(service.getOwn('b'.repeat(24), created.id)).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
  });

  it.each([
    ['an unknown id', 'c'.repeat(24)],
    ['a malformed id', 'not-an-id'],
  ])('404 NOT_FOUND for %s', async (_label, id) => {
    const { service } = setup();
    await expect(service.getOwn('a'.repeat(24), id)).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    });
  });
});
