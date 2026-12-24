import { SavedService } from '../../../src/modules/saved/saved.service';
import { createInMemoryRepositories } from '../../../src/repositories/memory';
import {
  createPublished,
  createRecipe,
  createUser,
  INVALID_ID,
  MISSING_ID,
} from '../../contract/helpers';

async function setup() {
  const repos = createInMemoryRepositories();
  const maya = await createUser(repos, 'Maya');
  const lina = await createUser(repos, 'Lina');
  const recipe = await createPublished(repos, maya.id, new Date('2026-12-20T10:00:00Z'));
  const service = new SavedService(repos.saved, repos.published);
  return { repos, service, maya, lina, recipe };
}

describe('SavedService.save', () => {
  it("saves another user's published recipe and returns it with its author", async () => {
    const { repos, service, maya, lina, recipe } = await setup();

    expect(await service.save(lina.id, recipe.id)).toEqual({
      id: expect.any(String),
      recipe: expect.objectContaining({
        id: recipe.id,
        title: recipe.title,
        ownerId: maya.id,
        ownerName: 'Maya',
      }),
      savedAt: expect.any(String),
    });
    expect(await repos.saved.findByUser(lina.id)).toHaveLength(1);
  });

  it('does not change the recipe or its owner (BR-04)', async () => {
    const { repos, service, lina, recipe } = await setup();
    const before = await repos.published.findPublishedById(recipe.id);

    await service.save(lina.id, recipe.id);

    expect(await repos.published.findPublishedById(recipe.id)).toEqual(before);
  });

  it('404 for a private recipe, for its owner too', async () => {
    const { repos, service, maya, lina } = await setup();
    const secret = await createRecipe(repos, maya.id);

    for (const user of [maya, lina]) {
      await expect(service.save(user.id, secret.id)).rejects.toMatchObject({
        status: 404,
        code: 'NOT_FOUND',
      });
    }
  });

  it.each([MISSING_ID, INVALID_ID])('404 for the unknown id %s', async (id) => {
    const { service, lina } = await setup();
    await expect(service.save(lina.id, id)).rejects.toMatchObject({ status: 404 });
  });

  it("400 CANNOT_SAVE_OWN_RECIPE for the user's own published recipe", async () => {
    const { repos, service, maya, recipe } = await setup();

    await expect(service.save(maya.id, recipe.id)).rejects.toMatchObject({
      status: 400,
      code: 'CANNOT_SAVE_OWN_RECIPE',
    });
    expect(await repos.saved.findByUser(maya.id)).toEqual([]);
  });

  it('409 ALREADY_SAVED the second time, without a duplicate', async () => {
    const { repos, service, lina, recipe } = await setup();
    await service.save(lina.id, recipe.id);

    await expect(service.save(lina.id, recipe.id)).rejects.toMatchObject({
      status: 409,
      code: 'ALREADY_SAVED',
    });
    expect(await repos.saved.findByUser(lina.id)).toHaveLength(1);
  });

  it('passes on an unexpected repository error', async () => {
    const { repos, service, lina, recipe } = await setup();
    jest.spyOn(repos.saved, 'save').mockRejectedValue(new Error('database down'));

    await expect(service.save(lina.id, recipe.id)).rejects.toThrow('database down');
  });
});

describe('SavedService.list', () => {
  it("returns only the user's saved recipes, newest first, with their authors", async () => {
    const { repos, service, maya, lina, recipe } = await setup();
    const later = await createPublished(repos, maya.id, new Date('2026-12-21T10:00:00Z'));
    const omar = await createUser(repos, 'Omar');
    await service.save(lina.id, later.id);
    await service.save(lina.id, recipe.id);
    await service.save(omar.id, later.id);

    const { items } = await service.list(lina.id);

    expect(items.map((saved) => saved.recipe.id)).toEqual([recipe.id, later.id]);
    expect(items.map((saved) => saved.recipe.ownerName)).toEqual(['Maya', 'Maya']);
  });

  it('is empty when nothing is saved', async () => {
    const { service, lina } = await setup();
    expect(await service.list(lina.id)).toEqual({ items: [] });
  });
});

describe('SavedService.remove', () => {
  it("removes only this user's saved row and keeps the recipe", async () => {
    const { repos, service, maya, lina, recipe } = await setup();
    const other = await createPublished(repos, maya.id, new Date('2026-12-21T10:00:00Z'));
    const omar = await createUser(repos, 'Omar');
    await service.save(lina.id, recipe.id);
    await service.save(lina.id, other.id);
    await service.save(omar.id, recipe.id);
    const before = await repos.published.findPublishedById(recipe.id);

    await service.remove(lina.id, recipe.id);

    const left = await service.list(lina.id);
    expect(left.items.map((saved) => saved.recipe.id)).toEqual([other.id]);
    expect((await service.list(omar.id)).items).toHaveLength(1);
    expect(await repos.published.findPublishedById(recipe.id)).toEqual(before);
  });

  it('404 when the recipe is not in the collection, and nothing changes', async () => {
    const { repos, service, maya, lina, recipe } = await setup();
    const other = await createPublished(repos, maya.id, new Date('2026-12-21T10:00:00Z'));
    await service.save(lina.id, other.id);

    for (const id of [recipe.id, MISSING_ID, INVALID_ID]) {
      await expect(service.remove(lina.id, id)).rejects.toMatchObject({
        status: 404,
        code: 'NOT_FOUND',
      });
    }
    expect((await service.list(lina.id)).items).toHaveLength(1);
  });
});
