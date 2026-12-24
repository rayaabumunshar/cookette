import type { SavedRecipeDTO } from '../../../api/types';
import { savedMeta } from '../format';

const saved = (ingredients: string[], savedAt: string) =>
  ({ id: 's1', recipe: { ingredients }, savedAt }) as SavedRecipeDTO;

describe('savedMeta', () => {
  it('shows the ingredient count and the day it was saved', () => {
    expect(savedMeta(saved(['lentils', 'onion'], '2026-12-24T12:00:00.000Z'))).toBe(
      '2 ingredients · Saved 24 Dec 2026',
    );
  });

  it('leaves out a date it cannot read', () => {
    expect(savedMeta(saved(['lentils'], ''))).toBe('1 ingredient');
  });
});
