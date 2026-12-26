import { apiRequest } from '../client';
import {
  createRecipe,
  deleteRecipe,
  getRecipe,
  listRecipes,
  publishRecipe,
  updateRecipe,
} from '../recipes';
import type { RecipeDTO, RecipeInput } from '../types';

jest.mock('../client');

beforeEach(() => jest.mocked(apiRequest).mockReset());

const input: RecipeInput = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};

describe('createRecipe', () => {
  it('POSTs the recipe to /recipes with the signed-in token and returns the created recipe', async () => {
    const created = { id: 'r1', ...input, status: 'PRIVATE', publishedAt: null } as RecipeDTO;
    jest.mocked(apiRequest).mockResolvedValue(created);

    await expect(createRecipe(input)).resolves.toBe(created);

    // No `auth: false`: this call must send the Bearer token.
    expect(apiRequest).toHaveBeenCalledWith('/recipes', { method: 'POST', body: input });
  });

  it('lets API errors through so the form can show them', async () => {
    const failure = new Error('boom');
    jest.mocked(apiRequest).mockRejectedValue(failure);

    await expect(createRecipe(input)).rejects.toBe(failure);
  });
});

describe('listRecipes', () => {
  it('GETs /recipes (with the token) and returns the items', async () => {
    const items = [{ id: 'r1' }, { id: 'r2' }] as RecipeDTO[];
    jest.mocked(apiRequest).mockResolvedValue({ items });

    await expect(listRecipes()).resolves.toBe(items);
    expect(apiRequest).toHaveBeenCalledWith('/recipes');
  });
});

describe('getRecipe', () => {
  it('GETs /recipes/:id and returns the recipe', async () => {
    const recipe = { id: 'r1' } as RecipeDTO;
    jest.mocked(apiRequest).mockResolvedValue(recipe);

    await expect(getRecipe('r1')).resolves.toBe(recipe);
    expect(apiRequest).toHaveBeenCalledWith('/recipes/r1');
  });

  it('escapes the id so it cannot change the path', async () => {
    jest.mocked(apiRequest).mockResolvedValue({});
    await getRecipe('a/b?c');
    expect(apiRequest).toHaveBeenCalledWith('/recipes/a%2Fb%3Fc');
  });
});

describe('updateRecipe', () => {
  it('PATCHes /recipes/:id with only the given fields and returns the result', async () => {
    const recipe = { id: 'r1' } as RecipeDTO;
    jest.mocked(apiRequest).mockResolvedValue(recipe);

    await expect(updateRecipe('r1', { title: 'Tart' })).resolves.toBe(recipe);
    expect(apiRequest).toHaveBeenCalledWith('/recipes/r1', {
      method: 'PATCH',
      body: { title: 'Tart' },
    });
  });
});

describe('deleteRecipe', () => {
  it('sends DELETE /recipes/:id', async () => {
    jest.mocked(apiRequest).mockResolvedValue(undefined);

    await expect(deleteRecipe('r1')).resolves.toBeUndefined();
    expect(apiRequest).toHaveBeenCalledWith('/recipes/r1', { method: 'DELETE' });
  });

  it('lets API errors through so the screen can show them', async () => {
    const failure = new Error('boom');
    jest.mocked(apiRequest).mockRejectedValue(failure);

    await expect(deleteRecipe('r1')).rejects.toBe(failure);
  });
});

describe('publishRecipe', () => {
  beforeEach(() => jest.mocked(apiRequest).mockResolvedValue({}));

  it('PATCHes /recipes/:id/publish with the trimmed story', async () => {
    await publishRecipe('r1', '  So good.  ');
    expect(apiRequest).toHaveBeenCalledWith('/recipes/r1/publish', {
      method: 'PATCH',
      body: { caption: 'So good.' },
    });
  });

  it('sends no body when there is no story', async () => {
    await publishRecipe('r1', '   ');
    expect(apiRequest).toHaveBeenCalledWith('/recipes/r1/publish', {
      method: 'PATCH',
      body: undefined,
    });
  });
});
