import { ApiError } from '../../../api/client';
import { listSaved, saveRecipe } from '../../../api/saved';
import { isAlreadySaved, trySave } from '../saveStatus';

jest.mock('../../../api/saved', () => ({ listSaved: jest.fn(), saveRecipe: jest.fn() }));

const mockList = listSaved as jest.Mock;
const mockSave = saveRecipe as jest.Mock;

describe('isAlreadySaved', () => {
  it('looks for the recipe id, not the id of the saved row', async () => {
    mockList.mockResolvedValue([{ id: 's1', recipe: { id: 'r1' }, savedAt: '' }]);

    await expect(isAlreadySaved('r1')).resolves.toBe(true);
    await expect(isAlreadySaved('s1')).resolves.toBe(false);
  });

  it('is false when the collection cannot be loaded', async () => {
    mockList.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'offline'));
    await expect(isAlreadySaved('r1')).resolves.toBe(false);
  });
});

describe('trySave', () => {
  it('has no message when the recipe was saved', async () => {
    mockSave.mockResolvedValue({});
    await expect(trySave('r1')).resolves.toBeNull();
    expect(mockSave).toHaveBeenCalledWith('r1');
  });

  it('treats 409 ALREADY_SAVED as saved', async () => {
    mockSave.mockRejectedValue(new ApiError(409, 'ALREADY_SAVED', 'Already there.'));
    await expect(trySave('r1')).resolves.toBeNull();
  });

  it.each([
    [new ApiError(0, 'NETWORK_ERROR', "Can't reach Cookette."), "Can't reach Cookette."],
    [new ApiError(404, 'NOT_FOUND', 'Recipe not found.'), 'Recipe not found.'],
    [new Error('boom'), 'Something went wrong. Please try again.'],
  ])('returns the message to show for %s', async (error, message) => {
    mockSave.mockRejectedValue(error);
    await expect(trySave('r1')).resolves.toBe(message);
  });
});
