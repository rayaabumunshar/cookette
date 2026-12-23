import { setFlash, takeFlash } from '../flash';

describe('flash message', () => {
  it('is empty until something is set', () => expect(takeFlash()).toBeNull());

  it('is handed over once', () => {
    setFlash('Changes saved');
    expect(takeFlash()).toBe('Changes saved');
    expect(takeFlash()).toBeNull();
  });
});
