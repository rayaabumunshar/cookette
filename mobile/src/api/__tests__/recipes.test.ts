import { apiRequest } from '../client';
import { createRecipe } from '../recipes';
import type { RecipeDTO, RecipeInput } from '../types';

jest.mock('../client');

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
