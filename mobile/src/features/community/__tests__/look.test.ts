import { COVERS, initialOf, pick } from '../look';

describe('initialOf', () => {
  it('takes the first letter, in capitals', () => expect(initialOf('  lina demo')).toBe('L'));
  it('keeps an emoji whole', () => expect(initialOf('🧁 Baker')).toBe('🧁'));
  it('falls back for an empty name', () => expect(initialOf('   ')).toBe('?'));
});

describe('pick', () => {
  it('always gives the same choice for the same key', () => {
    expect(pick('6b2c1ee4345edac8a8f1c516', COVERS)).toBe(pick('6b2c1ee4345edac8a8f1c516', COVERS));
  });
  it('always returns one of the choices', () => {
    for (const key of ['', 'a', 'Lina Demo', 'x'.repeat(500)]) {
      expect(COVERS).toContain(pick(key, COVERS));
    }
  });
});
