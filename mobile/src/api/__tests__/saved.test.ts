import { apiRequest } from '../client';
import { listSaved, removeSaved, saveRecipe } from '../saved';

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

  it('deletes by recipe id', async () => {
    (apiRequest as jest.Mock).mockResolvedValue(undefined);

    await expect(removeSaved('r/1')).resolves.toBeUndefined();
    expect(apiRequest).toHaveBeenCalledWith('/saved-recipes/r%2F1', { method: 'DELETE' });
  });
});
