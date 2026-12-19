import { badgeTone } from '../badgeTone';

describe('badgeTone', () => {
  it('maps PRIVATE recipes to the private tone', () => {
    expect(badgeTone('PRIVATE')).toBe('private');
  });

  it('maps PUBLISHED recipes to the published tone', () => {
    expect(badgeTone('PUBLISHED')).toBe('published');
  });
});
