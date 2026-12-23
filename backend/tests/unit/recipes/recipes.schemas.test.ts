import { recipeInputSchema, recipePatchSchema } from '../../../src/modules/recipes/recipes.schemas';

const valid = {
  title: 'Pink lemonade cupcakes',
  ingredients: ['2 cups flour', '1 cup sugar'],
  instructions: 'Mix. Bake. Frost.',
};

function issuePaths(input: unknown): string[] {
  const result = recipeInputSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
}

describe('recipeInputSchema', () => {
  it('accepts a valid recipe', () => {
    expect(recipeInputSchema.parse(valid)).toEqual(valid);
  });

  it('trims the title, every ingredient and the instructions', () => {
    const parsed = recipeInputSchema.parse({
      title: '  Cupcakes  ',
      ingredients: ['  flour ', ' sugar'],
      instructions: '  Bake.  ',
    });
    expect(parsed).toEqual({
      title: 'Cupcakes',
      ingredients: ['flour', 'sugar'],
      instructions: 'Bake.',
    });
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['only spaces', '   '],
    ['over 100 characters', 'x'.repeat(101)],
  ])('rejects a title that is %s', (_label, title) => {
    expect(issuePaths({ ...valid, title })).toEqual(['title']);
  });

  it('accepts a title of exactly 100 characters', () => {
    expect(recipeInputSchema.safeParse({ ...valid, title: 'x'.repeat(100) }).success).toBe(true);
  });

  it.each([
    ['missing', undefined],
    ['an empty list', []],
    ['not a list', 'flour'],
  ])('rejects ingredients that are %s', (_label, ingredients) => {
    expect(issuePaths({ ...valid, ingredients })).toEqual(['ingredients']);
  });

  it('rejects more than 50 ingredients, and accepts exactly 50', () => {
    expect(issuePaths({ ...valid, ingredients: Array(51).fill('salt') })).toEqual(['ingredients']);
    expect(
      recipeInputSchema.safeParse({ ...valid, ingredients: Array(50).fill('salt') }).success,
    ).toBe(true);
  });

  it('rejects a blank or over-long ingredient, reported on the ingredients field', () => {
    expect(issuePaths({ ...valid, ingredients: ['flour', '   '] })).toEqual(['ingredients']);
    expect(issuePaths({ ...valid, ingredients: ['x'.repeat(201)] })).toEqual(['ingredients']);
    expect(recipeInputSchema.safeParse({ ...valid, ingredients: ['x'.repeat(200)] }).success).toBe(
      true,
    );
  });

  it.each([
    ['missing', undefined],
    ['only spaces', '  \n '],
    ['over 5000 characters', 'x'.repeat(5001)],
  ])('rejects instructions that are %s', (_label, instructions) => {
    expect(issuePaths({ ...valid, instructions })).toEqual(['instructions']);
  });

  it.each([
    ['status', 'PUBLISHED'],
    ['ownerId', 'a'.repeat(24)],
    ['id', 'x'],
    ['publishedAt', null],
  ])('rejects the extra key %s', (key, value) => {
    expect(recipeInputSchema.safeParse({ ...valid, [key]: value }).success).toBe(false);
  });
});

describe('recipePatchSchema', () => {
  it('accepts any one field and trims it', () => {
    expect(recipePatchSchema.parse({ title: '  Tart ' })).toEqual({ title: 'Tart' });
    expect(recipePatchSchema.parse({ ingredients: [' egg '] })).toEqual({ ingredients: ['egg'] });
    expect(recipePatchSchema.parse({ instructions: ' Bake. ' })).toEqual({
      instructions: 'Bake.',
    });
  });

  it.each([
    ['nothing at all', {}],
    ['a blank title', { title: '  ' }],
    ['an empty ingredient list', { ingredients: [] }],
    ['blank instructions', { instructions: '' }],
    ['status', { title: 'x', status: 'PUBLISHED' }],
    ['ownerId', { title: 'x', ownerId: 'a'.repeat(24) }],
    ['publishedAt', { publishedAt: '2026-01-01T00:00:00.000Z' }],
  ])('rejects %s', (_label, body) => {
    expect(recipePatchSchema.safeParse(body).success).toBe(false);
  });
});
