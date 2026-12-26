import { createInMemoryRepositories } from '../../../src/repositories/memory';
import { describeImportedLinkRepositoryContract } from '../../contract/imported-link-repository.contract';
import { describeRecipeRepositoryContract } from '../../contract/recipe-repository.contract';
import { describeSavedRecipeRepositoryContract } from '../../contract/saved-recipe-repository.contract';
import { describeSessionRepositoryContract } from '../../contract/session-repository.contract';
import { describeUserRepositoryContract } from '../../contract/user-repository.contract';

// Each test gets a brand-new, empty set of repositories.
const makeRepos = () => createInMemoryRepositories();

describeUserRepositoryContract('in-memory', makeRepos);
describeSessionRepositoryContract('in-memory', makeRepos);
describeRecipeRepositoryContract('in-memory', makeRepos);
describeSavedRecipeRepositoryContract('in-memory', makeRepos);
describeImportedLinkRepositoryContract('in-memory', makeRepos);

describe('createInMemoryRepositories', () => {
  it('returns repositories that share one store and do not leak between instances', async () => {
    const a = createInMemoryRepositories();
    const b = createInMemoryRepositories();
    await a.users.create({ displayName: 'Only in A', email: 'a@example.com', passwordHash: 'h' });

    expect(await a.users.findByEmailWithHash('a@example.com')).not.toBeNull();
    expect(await b.users.findByEmailWithHash('a@example.com')).toBeNull();
  });

  it('exposes one object as both RecipeRepository and PublishedRecipeQueries', () => {
    const repos = createInMemoryRepositories();
    expect(repos.published).toBe(repos.recipes);
  });
});
