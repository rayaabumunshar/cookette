import { formatDate, ingredientCount, recipeMeta, statusLabel } from '../format';

describe('ingredientCount', () => {
  it('uses the singular for one', () => expect(ingredientCount(1)).toBe('1 ingredient'));
  it('uses the plural otherwise', () => {
    expect(ingredientCount(0)).toBe('0 ingredients');
    expect(ingredientCount(4)).toBe('4 ingredients');
  });
});

describe('formatDate', () => {
  it('writes day, short month and year', () => {
    expect(formatDate(new Date(2026, 11, 23, 12).toISOString())).toBe('23 Dec 2026');
  });
  it('is empty for something that is not a date', () => expect(formatDate('nope')).toBe(''));
});

describe('recipeMeta', () => {
  it('joins the ingredient count and the date', () => {
    const createdAt = new Date(2026, 0, 5, 12).toISOString();
    expect(recipeMeta({ ingredients: ['a', 'b'], createdAt })).toBe('2 ingredients · 5 Jan 2026');
  });
  it('drops the date when it cannot be read', () => {
    expect(recipeMeta({ ingredients: ['a'], createdAt: 'nope' })).toBe('1 ingredient');
  });
});

describe('statusLabel', () => {
  it('is friendly', () => {
    expect(statusLabel('PRIVATE')).toBe('Private');
    expect(statusLabel('PUBLISHED')).toBe('Published');
  });
});
