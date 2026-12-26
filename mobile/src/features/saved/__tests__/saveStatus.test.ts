import { ApiError } from '../../../api/client';
import { listSaved, removeSaved, saveRecipe } from '../../../api/saved';
import type { SavedRecipeDTO } from '../../../api/types';
import { isAlreadySaved, tryRemove, trySave, withoutSaved, withSaved } from '../saveStatus';

jest.mock('../../../api/saved', () => ({
  listSaved: jest.fn(),
  removeSaved: jest.fn(),
  saveRecipe: jest.fn(),
}));

const mockList = listSaved as jest.Mock;
const mockSave = saveRecipe as jest.Mock;
const mockRemove = removeSaved as jest.Mock;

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

describe('tryRemove', () => {
  it('has no message when the recipe was removed', async () => {
    mockRemove.mockResolvedValue(undefined);
    await expect(tryRemove('r1')).resolves.toBeNull();
    expect(mockRemove).toHaveBeenCalledWith('r1');
  });

  it('treats 404 as removed', async () => {
    mockRemove.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Not in your collection.'));
    await expect(tryRemove('r1')).resolves.toBeNull();
  });

  it.each([
    [new ApiError(0, 'NETWORK_ERROR', "Can't reach Cookette."), "Can't reach Cookette."],
    [new Error('boom'), 'Something went wrong. Please try again.'],
  ])('returns the message to show for %s', async (error, message) => {
    mockRemove.mockRejectedValue(error);
    await expect(tryRemove('r1')).resolves.toBe(message);
  });
});

describe('withoutSaved and withSaved', () => {
  const item = (id: string, savedAt: string) => ({ id, savedAt }) as SavedRecipeDTO;
  const newest = item('s3', '2026-12-24T10:00:00.000Z');
  const middle = item('s2', '2026-12-23T10:00:00.000Z');
  const oldest = item('s1', '2026-12-22T10:00:00.000Z');

  it('takes one recipe out and puts it back in its old place', () => {
    const list = [newest, middle, oldest];
    const shorter = withoutSaved(list, middle);

    expect(shorter).toEqual([newest, oldest]);
    expect(withSaved(shorter, middle)).toEqual(list);
  });

  it('does not add a recipe twice when a reload already brought it back', () => {
    expect(withSaved([newest, middle], middle)).toEqual([newest, middle]);
  });
});
