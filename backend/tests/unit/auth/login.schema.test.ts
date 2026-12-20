import { loginSchema } from '../../../src/modules/auth/auth.schemas';

function messagesFor(input: unknown): Record<string, string> {
  const result = loginSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((i) => [String(i.path[0]), i.message]));
}

describe('loginSchema', () => {
  it('accepts an email and a password', () => {
    expect(loginSchema.parse({ email: 'maya@example.com', password: 'cookie123' })).toEqual({
      email: 'maya@example.com',
      password: 'cookie123',
    });
  });

  it('trims and lower-cases the email but leaves the password as typed', () => {
    expect(loginSchema.parse({ email: '  Maya@Example.COM ', password: ' pass ' })).toEqual({
      email: 'maya@example.com',
      password: ' pass ',
    });
  });

  it('does not apply the registration strength rule to the password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
  });

  it('requires both fields', () => {
    expect(messagesFor({})).toEqual({
      email: 'Enter a valid email address.',
      password: 'Password is required.',
    });
  });

  it.each([
    ['empty email', { email: '', password: 'x' }, 'email', 'Enter a valid email address.'],
    ['blank email', { email: '   ', password: 'x' }, 'email', 'Enter a valid email address.'],
    ['empty password', { email: 'a@b.co', password: '' }, 'password', 'Password is required.'],
    ['numeric password', { email: 'a@b.co', password: 123 }, 'password', 'Password is required.'],
  ])('rejects %s', (_label, input, field, message) => {
    expect(messagesFor(input)[field]).toBe(message);
  });

  it('ignores unknown fields', () => {
    const parsed = loginSchema.parse({ email: 'a@b.co', password: 'x', extra: true });
    expect(parsed).toEqual({ email: 'a@b.co', password: 'x' });
  });
});
