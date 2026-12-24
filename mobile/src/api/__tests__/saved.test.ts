import { apiRequest } from '../client';
import { listSaved, saveRecipe } from '../saved';

jest.mock('../client', () => ({ apiRequest: jest.fn() }));

const saved = { id: 's1', recipe: { id: 'r1' }, savedAt: '' };

describe('saved api', () => {
  it('posts the recipe id and returns the saved recipe', async () => {
    (apiRequest as jest.Mock).mockResolvedValue(saved);

    await expect(saveRecipe('r1')).resolves.toEqual(saved);
    expect(apiRequest).toHaveBeenCalledWith('/saved-recipes', {
      method: 'POST',
      body: { recipeId: 'r1' },
    });
  });

  it('unwraps the list', async () => {
    (apiRequest as jest.Mock).mockResolvedValue({ items: [saved] });

    await expect(listSaved()).resolves.toEqual([saved]);
    expect(apiRequest).toHaveBeenCalledWith('/saved-recipes');
  });
});
