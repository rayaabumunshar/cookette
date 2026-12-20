import { HOME_ROUTE, LOGIN_ROUTE, redirectTarget } from '../routeGuard';

describe('redirectTarget', () => {
  describe('while loading', () => {
    it.each([[[]], [['(auth)', 'login']], [['(tabs)', 'account']]])(
      'never redirects (segments %j)',
      (segments) => {
        expect(redirectTarget('loading', segments)).toBeNull();
      },
    );
  });

  describe('signed out', () => {
    it('stays on the login and register screens', () => {
      expect(redirectTarget('signedOut', ['(auth)', 'login'])).toBeNull();
      expect(redirectTarget('signedOut', ['(auth)', 'register'])).toBeNull();
    });

    it.each([
      [[]],
      [['index']],
      [['(tabs)', 'my-recipes']],
      [['(tabs)', 'account']],
      [['(tabs)', 'admin']],
      [['recipes', 'new']],
      [['recipes', '[id]']],
      [['community', '[id]']],
      [['import']],
    ])('sends protected screen %j to Login', (segments) => {
      expect(redirectTarget('signedOut', segments)).toBe(LOGIN_ROUTE);
    });
  });

  describe('signed in', () => {
    it('leaves the login and register screens for My Recipes', () => {
      expect(redirectTarget('signedIn', ['(auth)', 'login'])).toBe(HOME_ROUTE);
      expect(redirectTarget('signedIn', ['(auth)', 'register'])).toBe(HOME_ROUTE);
    });

    it('sends the app root to My Recipes', () => {
      expect(redirectTarget('signedIn', [])).toBe(HOME_ROUTE);
      expect(redirectTarget('signedIn', ['index'])).toBe(HOME_ROUTE);
    });

    it.each([
      [['(tabs)', 'my-recipes']],
      [['(tabs)', 'account']],
      [['recipes', 'new']],
      [['community', '[id]']],
      [['import']],
    ])('leaves %j alone', (segments) => {
      expect(redirectTarget('signedIn', segments)).toBeNull();
    });
  });
});
