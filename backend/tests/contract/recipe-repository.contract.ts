import { INVALID_ID, MISSING_ID, createPublished, createRecipe, createUser } from './helpers';
import type { MakeRepos } from './helpers';

/** Covers both RecipeRepository and PublishedRecipeQueries (one class implements both). */
export function describeRecipeRepositoryContract(name: string, makeRepos: MakeRepos): void {
  describe(`RecipeRepository contract: ${name}`, () => {
    describe('create / find', () => {
      it('creates a PRIVATE recipe with no publishedAt', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);

        const recipe = await repos.recipes.create({
          ownerId: owner.id,
          title: 'Rose Water Cupcakes',
          ingredients: ['flour', 'rose water'],
          instructions: 'Bake.',
        });

        expect(recipe.id).toEqual(expect.any(String));
        expect(recipe).toMatchObject({
          ownerId: owner.id,
          title: 'Rose Water Cupcakes',
          ingredients: ['flour', 'rose water'],
          instructions: 'Bake.',
          status: 'PRIVATE',
          publishedAt: null,
          caption: null,
        });
        expect(recipe.createdAt).toBeInstanceOf(Date);
        expect(recipe.updatedAt).toBeInstanceOf(Date);
      });

      it('finds a recipe by id', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);

        expect(await repos.recipes.findById(created.id)).toMatchObject({
          id: created.id,
          title: created.title,
        });
      });

      it('returns null for a missing or malformed id', async () => {
        const { recipes } = await makeRepos();
        expect(await recipes.findById(MISSING_ID)).toBeNull();
        expect(await recipes.findById(INVALID_ID)).toBeNull();
      });
    });

    describe('findByOwner', () => {
      it('returns only the owner’s recipes, newest first', async () => {
        const repos = await makeRepos();
        const a = await createUser(repos, 'A');
        const b = await createUser(repos, 'B');
        await createRecipe(repos, a.id, { title: 'A first' });
        await createRecipe(repos, b.id, { title: 'B only' });
        await createRecipe(repos, a.id, { title: 'A second' });

        const list = await repos.recipes.findByOwner(a.id);

        expect(list.map((r) => r.title)).toEqual(['A second', 'A first']);
      });

      it('returns an empty list for an owner with no recipes', async () => {
        const repos = await makeRepos();
        expect(await repos.recipes.findByOwner(MISSING_ID)).toEqual([]);
        expect(await repos.recipes.findByOwner(INVALID_ID)).toEqual([]);
      });
    });

    describe('update', () => {
      it('changes title, ingredients and instructions', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);

        const updated = await repos.recipes.update(created.id, {
          title: 'New title',
          ingredients: ['x'],
          instructions: 'New steps',
        });

        expect(updated).toMatchObject({
          title: 'New title',
          ingredients: ['x'],
          instructions: 'New steps',
        });
        expect(await repos.recipes.findById(created.id)).toMatchObject({ title: 'New title' });
      });

      it('supports a partial change and leaves other fields alone', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id, {
          title: 'Keep',
          instructions: 'Keep steps',
        });

        const updated = await repos.recipes.update(created.id, { title: 'Changed' });

        expect(updated).toMatchObject({
          title: 'Changed',
          instructions: 'Keep steps',
          ingredients: created.ingredients,
        });
      });

      it('ignores any field that is not title/ingredients/instructions', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const other = await createUser(repos);
        const created = await createRecipe(repos, owner.id);

        const updated = await repos.recipes.update(created.id, {
          title: 'Sneaky',
          status: 'PUBLISHED',
          ownerId: other.id,
        } as never);

        expect(updated).toMatchObject({
          title: 'Sneaky',
          status: 'PRIVATE',
          ownerId: owner.id,
          publishedAt: null,
          caption: null,
        });
      });

      it('returns null for a missing or malformed id', async () => {
        const { recipes } = await makeRepos();
        expect(await recipes.update(MISSING_ID, { title: 'x' })).toBeNull();
        expect(await recipes.update(INVALID_ID, { title: 'x' })).toBeNull();
      });
    });

    describe('markPublished', () => {
      it('publishes a recipe and records publishedAt', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);
        const at = new Date('2026-12-01T10:00:00.000Z');

        const published = await repos.recipes.markPublished(created.id, at);

        expect(published).toMatchObject({ status: 'PUBLISHED' });
        expect(published?.publishedAt).toEqual(at);
      });

      it('is idempotent and keeps the first publishedAt', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);
        const first = new Date('2026-12-01T10:00:00.000Z');
        const later = new Date('2026-12-05T10:00:00.000Z');

        await repos.recipes.markPublished(created.id, first);
        const again = await repos.recipes.markPublished(created.id, later);

        expect(again?.status).toBe('PUBLISHED');
        expect(again?.publishedAt).toEqual(first);
      });

      it('stores the caption of the first publication only', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);
        const at = new Date('2026-12-01T10:00:00.000Z');

        // A leading "$" must be kept as text (Mongo reads it as a field name in a pipeline).
        const first = await repos.recipes.markPublished(created.id, at, '$5 cake, so good');
        const again = await repos.recipes.markPublished(created.id, at, 'a different story');

        expect(first?.caption).toBe('$5 cake, so good');
        expect(again?.caption).toBe('$5 cake, so good');
        expect((await repos.published.findPublishedById(created.id))?.caption).toBe(
          '$5 cake, so good',
        );
      });

      it('does not add a caption when an already published recipe is published again', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);

        await repos.recipes.markPublished(created.id, new Date());
        const again = await repos.recipes.markPublished(created.id, new Date(), 'late story');

        expect(again?.caption).toBeNull();
      });

      it('returns null for a missing or malformed id', async () => {
        const { recipes } = await makeRepos();
        expect(await recipes.markPublished(MISSING_ID, new Date())).toBeNull();
        expect(await recipes.markPublished(INVALID_ID, new Date())).toBeNull();
      });
    });

    describe('deleteById', () => {
      it('deletes once, then reports false', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const created = await createRecipe(repos, owner.id);

        expect(await repos.recipes.deleteById(created.id)).toBe(true);
        expect(await repos.recipes.findById(created.id)).toBeNull();
        expect(await repos.recipes.deleteById(created.id)).toBe(false);
      });

      it('returns false for a malformed id', async () => {
        const { recipes } = await makeRepos();
        expect(await recipes.deleteById(MISSING_ID)).toBe(false);
        expect(await recipes.deleteById(INVALID_ID)).toBe(false);
      });
    });

    describe('PublishedRecipeQueries', () => {
      const d = (day: number) => new Date(`2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`);

      it('never returns PRIVATE recipes', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        const priv = await createRecipe(repos, owner.id, { title: 'Secret' });
        await createPublished(repos, owner.id, d(1), { title: 'Public' });

        const page = await repos.published.findPublished({ page: 1, limit: 20 });

        expect(page.items.map((r) => r.title)).toEqual(['Public']);
        expect(page.total).toBe(1);
        expect(await repos.published.findPublishedById(priv.id)).toBeNull();
      });

      it('finds a published recipe by id with the owner’s display name', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos, 'Maya');
        const recipe = await createPublished(repos, owner.id, d(1));

        const found = await repos.published.findPublishedById(recipe.id);

        expect(found).toMatchObject({
          id: recipe.id,
          ownerId: owner.id,
          ownerName: 'Maya',
          status: 'PUBLISHED',
        });
      });

      it('fills ownerName on list results too', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos, 'Lina');
        await createPublished(repos, owner.id, d(1));

        const page = await repos.published.findPublished({ page: 1, limit: 20 });

        expect(page.items[0]?.ownerName).toBe('Lina');
      });

      it('returns null from findPublishedById for a missing or malformed id', async () => {
        const { published } = await makeRepos();
        expect(await published.findPublishedById(MISSING_ID)).toBeNull();
        expect(await published.findPublishedById(INVALID_ID)).toBeNull();
      });

      it('lists newest published first', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        // Created in one order, published in another: publishedAt decides the order.
        const first = await createRecipe(repos, owner.id, { title: 'Published last' });
        const second = await createRecipe(repos, owner.id, { title: 'Published first' });
        await repos.recipes.markPublished(second.id, d(1));
        await repos.recipes.markPublished(first.id, d(2));

        const page = await repos.published.findPublished({ page: 1, limit: 20 });

        expect(page.items.map((r) => r.title)).toEqual(['Published last', 'Published first']);
      });

      it('searches title and ingredients, case-insensitively', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        await createPublished(repos, owner.id, d(1), {
          title: 'Rose Cupcakes',
          ingredients: ['flour'],
        });
        await createPublished(repos, owner.id, d(2), {
          title: 'Salad',
          ingredients: ['Halloumi', 'mint'],
        });
        await createPublished(repos, owner.id, d(3), { title: 'Soup', ingredients: ['lentils'] });

        const byTitle = await repos.published.findPublished({ q: 'ROSE', page: 1, limit: 20 });
        const byIngredient = await repos.published.findPublished({
          q: 'halloumi',
          page: 1,
          limit: 20,
        });

        expect(byTitle.items.map((r) => r.title)).toEqual(['Rose Cupcakes']);
        expect(byIngredient.items.map((r) => r.title)).toEqual(['Salad']);
        expect(byIngredient.total).toBe(1);
      });

      it('trims q, and a blank q means no filter', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        await createPublished(repos, owner.id, d(1), { title: 'Soup' });
        await createPublished(repos, owner.id, d(2), { title: 'Salad' });

        const trimmed = await repos.published.findPublished({ q: '  soup  ', page: 1, limit: 20 });
        const blank = await repos.published.findPublished({ q: '   ', page: 1, limit: 20 });

        expect(trimmed.items.map((r) => r.title)).toEqual(['Soup']);
        expect(blank.total).toBe(2);
      });

      it('treats regex characters in q literally', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        await createPublished(repos, owner.id, d(1), { title: 'Plain soup' });
        await createPublished(repos, owner.id, d(2), { title: 'Mix (a+b) soup' });

        const dot = await repos.published.findPublished({ q: '.*', page: 1, limit: 20 });
        const parens = await repos.published.findPublished({ q: '(a+b)', page: 1, limit: 20 });

        expect(dot.items).toEqual([]);
        expect(parens.items.map((r) => r.title)).toEqual(['Mix (a+b) soup']);
      });

      it('paginates with correct page, limit and total', async () => {
        const repos = await makeRepos();
        const owner = await createUser(repos);
        for (let day = 1; day <= 5; day += 1) {
          await createPublished(repos, owner.id, d(day), { title: `Recipe ${day}` });
        }

        const p1 = await repos.published.findPublished({ page: 1, limit: 2 });
        const p2 = await repos.published.findPublished({ page: 2, limit: 2 });
        const p3 = await repos.published.findPublished({ page: 3, limit: 2 });
        const p4 = await repos.published.findPublished({ page: 4, limit: 2 });

        expect(p1.items.map((r) => r.title)).toEqual(['Recipe 5', 'Recipe 4']);
        expect(p2.items.map((r) => r.title)).toEqual(['Recipe 3', 'Recipe 2']);
        expect(p3.items.map((r) => r.title)).toEqual(['Recipe 1']);
        expect(p4.items).toEqual([]);
        expect([p1.page, p1.limit, p1.total]).toEqual([1, 2, 5]);
        expect(p4.total).toBe(5);
      });

      it('caps limit at 50', async () => {
        const { published } = await makeRepos();
        const page = await published.findPublished({ page: 1, limit: 500 });
        expect(page.limit).toBe(50);
      });
    });
  });
}
