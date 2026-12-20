import { DuplicateKeyError } from '../../src/repositories/types';
import { INVALID_ID, MISSING_ID, createPublished, createUser } from './helpers';
import type { MakeRepos } from './helpers';

export function describeSavedRecipeRepositoryContract(name: string, makeRepos: MakeRepos): void {
  describe(`SavedRecipeRepository contract: ${name}`, () => {
    const at = new Date('2026-12-01T10:00:00.000Z');

    async function setup() {
      const repos = await makeRepos();
      const owner = await createUser(repos, 'Maya');
      const saver = await createUser(repos, 'Lina');
      return { repos, owner, saver };
    }

    it('saves a recipe and returns it populated with ownerName', async () => {
      const { repos, owner, saver } = await setup();
      const recipe = await createPublished(repos, owner.id, at, { title: 'Soup' });

      const saved = await repos.saved.save(saver.id, recipe.id);

      expect(saved.id).toEqual(expect.any(String));
      expect(saved.savedAt).toBeInstanceOf(Date);
      expect(saved.recipe).toMatchObject({
        id: recipe.id,
        title: 'Soup',
        ownerId: owner.id,
        ownerName: 'Maya',
      });
    });

    it('throws DuplicateKeyError when the same user saves the same recipe twice', async () => {
      const { repos, owner, saver } = await setup();
      const recipe = await createPublished(repos, owner.id, at);
      await repos.saved.save(saver.id, recipe.id);

      await expect(repos.saved.save(saver.id, recipe.id)).rejects.toBeInstanceOf(DuplicateKeyError);
    });

    it('lets different users save the same recipe', async () => {
      const { repos, owner, saver } = await setup();
      const third = await createUser(repos, 'Third');
      const recipe = await createPublished(repos, owner.id, at);

      await repos.saved.save(saver.id, recipe.id);
      await expect(repos.saved.save(third.id, recipe.id)).resolves.toBeDefined();
    });

    it('lists only the user’s saved recipes, newest first, populated', async () => {
      const { repos, owner, saver } = await setup();
      const third = await createUser(repos, 'Third');
      const r1 = await createPublished(repos, owner.id, at, { title: 'One' });
      const r2 = await createPublished(repos, owner.id, at, { title: 'Two' });
      const r3 = await createPublished(repos, owner.id, at, { title: 'Three' });
      await repos.saved.save(saver.id, r1.id);
      await repos.saved.save(third.id, r3.id);
      await repos.saved.save(saver.id, r2.id);

      const list = await repos.saved.findByUser(saver.id);

      expect(list.map((s) => s.recipe.title)).toEqual(['Two', 'One']);
      expect(list[0]?.recipe.ownerName).toBe('Maya');
    });

    it('returns an empty list for a user with nothing saved', async () => {
      const { repos, saver } = await setup();
      expect(await repos.saved.findByUser(saver.id)).toEqual([]);
    });

    it('removes a saved recipe without deleting the recipe itself', async () => {
      const { repos, owner, saver } = await setup();
      const recipe = await createPublished(repos, owner.id, at);
      await repos.saved.save(saver.id, recipe.id);

      expect(await repos.saved.remove(saver.id, recipe.id)).toBe(true);
      expect(await repos.saved.findByUser(saver.id)).toEqual([]);
      expect(await repos.recipes.findById(recipe.id)).not.toBeNull();
      expect(await repos.saved.remove(saver.id, recipe.id)).toBe(false);
    });

    it('cannot remove another user’s saved row', async () => {
      const { repos, owner, saver } = await setup();
      const other = await createUser(repos, 'Other');
      const recipe = await createPublished(repos, owner.id, at);
      await repos.saved.save(saver.id, recipe.id);

      expect(await repos.saved.remove(other.id, recipe.id)).toBe(false);
      expect(await repos.saved.findByUser(saver.id)).toHaveLength(1);
    });

    it('returns false when removing with a missing or malformed recipe id', async () => {
      const { repos, saver } = await setup();
      expect(await repos.saved.remove(saver.id, MISSING_ID)).toBe(false);
      expect(await repos.saved.remove(saver.id, INVALID_ID)).toBe(false);
    });

    it('deleteAllForRecipe removes every user’s save of that recipe and returns the count', async () => {
      const { repos, owner, saver } = await setup();
      const third = await createUser(repos, 'Third');
      const target = await createPublished(repos, owner.id, at, { title: 'Target' });
      const keep = await createPublished(repos, owner.id, at, { title: 'Keep' });
      await repos.saved.save(saver.id, target.id);
      await repos.saved.save(third.id, target.id);
      await repos.saved.save(saver.id, keep.id);

      expect(await repos.saved.deleteAllForRecipe(target.id)).toBe(2);

      expect((await repos.saved.findByUser(saver.id)).map((s) => s.recipe.title)).toEqual(['Keep']);
      expect(await repos.saved.findByUser(third.id)).toEqual([]);
      expect(await repos.saved.deleteAllForRecipe(target.id)).toBe(0);
    });

    it('deleteAllForRecipe returns 0 for a missing or malformed id', async () => {
      const { repos } = await setup();
      expect(await repos.saved.deleteAllForRecipe(MISSING_ID)).toBe(0);
      expect(await repos.saved.deleteAllForRecipe(INVALID_ID)).toBe(0);
    });
  });
}
