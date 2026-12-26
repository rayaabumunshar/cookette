import { shareStep } from '../shareStep';

const shared = {
  status: 'signedIn',
  hasShareIntent: true,
  segments: ['(tabs)', 'my-recipes'],
  wasOnImport: false,
  alreadyOpened: false,
} as const;

describe('shareStep', () => {
  it.each([[['(tabs)', 'my-recipes']], [['recipes', 'new']], [['community', '[id]']]])(
    'opens the import screen when a signed-in user is on %j',
    (segments) => {
      expect(shareStep({ ...shared, segments })).toBe('open');
    },
  );

  it('does nothing when nothing was shared', () => {
    expect(shareStep({ ...shared, hasShareIntent: false })).toBe('wait');
  });

  it('waits while the session is loading (cold start)', () => {
    expect(shareStep({ ...shared, status: 'loading', segments: [] })).toBe('wait');
  });

  it('keeps the share while signed out', () => {
    expect(shareStep({ ...shared, status: 'signedOut', segments: ['(auth)', 'login'] })).toBe(
      'wait',
    );
  });

  it.each([[[]], [['index']], [['(auth)', 'login']], [['(auth)', 'register']]])(
    'waits for the route guard to leave %j first',
    (segments) => {
      expect(shareStep({ ...shared, segments })).toBe('wait');
    },
  );

  it('does not open a second import screen on top of the first', () => {
    expect(shareStep({ ...shared, segments: ['import'], alreadyOpened: true })).toBe('wait');
    expect(shareStep({ ...shared, alreadyOpened: true })).toBe('wait');
  });

  it('discards the share when the user leaves the import screen, so it cannot reopen', () => {
    expect(shareStep({ ...shared, wasOnImport: true, alreadyOpened: true })).toBe('discard');
  });

  it('keeps the share when the session expires on the import screen', () => {
    expect(
      shareStep({
        ...shared,
        status: 'signedOut',
        segments: ['(auth)', 'login'],
        wasOnImport: true,
      }),
    ).toBe('wait');
  });
});
