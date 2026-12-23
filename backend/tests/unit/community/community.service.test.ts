import { CommunityService } from '../../../src/modules/community/community.service';
import { createInMemoryRepositories } from '../../../src/repositories/memory';

async function setup() {
  const repos = createInMemoryRepositories();
  const author = await repos.users.create({
    displayName: 'Maya',
    email: 'maya@example.com',
    passwordHash: 'hash',
  });
  const add = async (title: string, publishedAt?: Date) => {
    const recipe = await repos.recipes.create({
      ownerId: author.id,
      title,
      ingredients: ['flour'],
      instructions: 'Bake.',
    });
    if (publishedAt) await repos.recipes.markPublished(recipe.id, publishedAt);
    return recipe;
  };
  return { service: new CommunityService(repos.published), add };
}

const day = (n: number) => new Date(Date.UTC(2026, 11, n));

describe('CommunityService.list', () => {
  it('returns only PUBLISHED recipes, newest publication first', async () => {
    const { service, add } = await setup();
    await add('Older', day(1));
    await add('Secret');
    await add('Newer', day(2));

    const result = await service.list({ page: 1, limit: 20 });

    expect(result.items.map((r) => r.title)).toEqual(['Newer', 'Older']);
    expect(result).toMatchObject({ page: 1, limit: 20, total: 2 });
  });

  it('gives the author name and ISO dates, and no email', async () => {
    const { service, add } = await setup();
    await add('Tart', day(3));

    const [recipe] = (await service.list({ page: 1, limit: 20 })).items;

    expect(recipe.ownerName).toBe('Maya');
    expect(recipe.publishedAt).toBe(day(3).toISOString());
    expect(JSON.stringify(recipe)).not.toContain('maya@example.com');
  });
});

describe('CommunityService.get', () => {
  it('returns a published recipe', async () => {
    const { service, add } = await setup();
    const recipe = await add('Tart', day(1));
    await expect(service.get(recipe.id)).resolves.toMatchObject({ title: 'Tart' });
  });

  it('404 for a PRIVATE recipe, an unknown id and a malformed id', async () => {
    const { service, add } = await setup();
    const secret = await add('Secret');
    for (const id of [secret.id, 'c'.repeat(24), 'not-an-id']) {
      await expect(service.get(id)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
    }
  });
});
