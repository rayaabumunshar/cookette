import { AdminService } from '../../../src/modules/admin/admin.service';
import { createInMemoryRepositories } from '../../../src/repositories/memory';

async function setup() {
  const repos = createInMemoryRepositories();
  const recipe = await repos.recipes.create({
    ownerId: '0'.repeat(24),
    title: 'Cake',
    ingredients: ['flour'],
    instructions: 'Bake.',
  });
  const cascade = jest.spyOn(repos.saved, 'deleteAllForRecipe');
  const service = new AdminService(repos.published, repos.recipes, repos.saved);
  return { repos, recipe, cascade, service };
}

it('answers NOT_FOUND for a private recipe and deletes nothing', async () => {
  const { repos, recipe, cascade, service } = await setup();
  await expect(service.remove(recipe.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  expect(await repos.recipes.findById(recipe.id)).not.toBeNull();
  expect(cascade).not.toHaveBeenCalled();
});

it('deletes a published recipe and its saved copies', async () => {
  const { repos, recipe, cascade, service } = await setup();
  await repos.recipes.markPublished(recipe.id, new Date());
  await service.remove(recipe.id);
  expect(await repos.recipes.findById(recipe.id)).toBeNull();
  expect(cascade).toHaveBeenCalledWith(recipe.id);
});
