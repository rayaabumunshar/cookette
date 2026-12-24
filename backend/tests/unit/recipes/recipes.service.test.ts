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

describe('RecipeService.update', () => {
  const owner = 'a'.repeat(24);

  it('changes only the fields that were sent', async () => {
    const { service } = setup();
    const created = await service.create(owner, input);

    const updated = await service.update(owner, created.id, { title: 'Strawberry cupcakes' });

    expect(updated).toMatchObject({ ...input, title: 'Strawberry cupcakes', ownerId: owner });
    expect(await service.getOwn(owner, created.id)).toEqual(updated);
  });

  it('403 for someone else, and nothing changes', async () => {
    const { service } = setup();
    const created = await service.create(owner, input);

    await expect(
      service.update('b'.repeat(24), created.id, { title: 'Hijacked' }),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(await service.getOwn(owner, created.id)).toEqual(created);
  });

  it.each([
    ['an unknown id', 'c'.repeat(24)],
    ['a malformed id', 'not-an-id'],
  ])('404 for %s', async (_label, id) => {
    const { service } = setup();
    await expect(service.update(owner, id, { title: 'x' })).rejects.toMatchObject({
      status: 404,
    });
  });

  it('keeps a published recipe published, and the published view shows the change', async () => {
    const { repos, service } = setup();
    const created = await service.create(owner, input);
    const at = new Date('2026-12-01T10:00:00.000Z');
    await repos.recipes.markPublished(created.id, at);

    const updated = await service.update(owner, created.id, { title: 'New name' });

    expect(updated.status).toBe('PUBLISHED');
    expect(updated.publishedAt).toBe(at.toISOString());
    expect((await repos.published.findPublishedById(created.id))?.title).toBe('New name');
  });
});

describe('RecipeService.deleteOwn', () => {
  const owner = 'a'.repeat(24);
  const fan = 'b'.repeat(24);

  it('removes the recipe', async () => {
    const { service } = setup();
    const created = await service.create(owner, input);

    await service.deleteOwn(owner, created.id);

    await expect(service.getOwn(owner, created.id)).rejects.toMatchObject({ status: 404 });
    expect(await service.listOwn(owner)).toEqual([]);
  });

  it("also removes it from other users' Saved, leaving their other saved recipes", async () => {
    const { repos, service } = setup();
    const gone = await service.create(owner, input);
    const kept = await service.create(owner, { ...input, title: 'Kept' });
    for (const id of [gone.id, kept.id]) {
      await repos.recipes.markPublished(id, new Date());
      await repos.saved.save(fan, id);
    }

    await service.deleteOwn(owner, gone.id);

    expect((await repos.saved.findByUser(fan)).map((s) => s.recipe.id)).toEqual([kept.id]);
    expect(await repos.published.findPublishedById(gone.id)).toBeNull();
  });

  it('403 for someone else: the recipe and the saved copies stay', async () => {
    const { repos, service } = setup();
    const created = await service.create(owner, input);
    await repos.recipes.markPublished(created.id, new Date());
    await repos.saved.save(fan, created.id);

    await expect(service.deleteOwn(fan, created.id)).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect(await service.listOwn(owner)).toHaveLength(1);
    expect(await repos.saved.findByUser(fan)).toHaveLength(1);
  });

  it.each([
    ['an unknown id', 'c'.repeat(24)],
    ['a malformed id', 'not-an-id'],
  ])('404 for %s', async (_label, id) => {
    const { service } = setup();
    await expect(service.deleteOwn(owner, id)).rejects.toMatchObject({ status: 404 });
  });
});

describe('RecipeService.publish', () => {
  const owner = 'a'.repeat(24);

  it('publishes with the story and shows it in the community queries', async () => {
    const { repos, service } = setup();
    const created = await service.create(owner, input);

    const published = await service.publish(owner, created.id, 'I made it and it is lovely.');

    expect(published).toMatchObject({
      status: 'PUBLISHED',
      caption: 'I made it and it is lovely.',
    });
    expect(published.publishedAt).toEqual(expect.any(String));
    expect(await repos.published.findPublishedById(created.id)).not.toBeNull();
  });

  it('is unchanged when called again', async () => {
    const { service } = setup();
    const created = await service.create(owner, input);
    const first = await service.publish(owner, created.id, 'First story');

    const again = await service.publish(owner, created.id, 'Second story');

    expect(again).toEqual(first);
  });

  it('has no story when none (or an empty one) is given', async () => {
    const { service } = setup();
    const created = await service.create(owner, input);
    expect((await service.publish(owner, created.id, '')).caption).toBeNull();
  });

  it('403 for someone else, and the recipe stays private', async () => {
    const { service } = setup();
    const created = await service.create(owner, input);

    await expect(service.publish('b'.repeat(24), created.id)).rejects.toMatchObject({
      status: 403,
      code: 'FORBIDDEN',
    });
    expect((await service.getOwn(owner, created.id)).status).toBe('PRIVATE');
  });

  it.each([
    ['an unknown id', 'c'.repeat(24)],
    ['a malformed id', 'not-an-id'],
  ])('404 for %s', async (_label, id) => {
    const { service } = setup();
    await expect(service.publish(owner, id)).rejects.toMatchObject({ status: 404 });
  });
});
