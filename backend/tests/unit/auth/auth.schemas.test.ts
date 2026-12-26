import { registerSchema } from '../../../src/modules/auth/auth.schemas';
import { PASSWORD_RULE_MESSAGE } from '../../../src/modules/auth/password';

const valid = { displayName: 'Maya', email: 'maya@example.com', password: 'cookie123' };

function messagesFor(input: unknown): Record<string, string> {
  const result = registerSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((i) => [String(i.path[0]), i.message]));
}

describe('registerSchema', () => {
  it('accepts a valid body', () => {
    expect(registerSchema.parse(valid)).toEqual(valid);
  });

  it('trims the name and trims + lower-cases the email', () => {
    const parsed = registerSchema.parse({
      ...valid,
      displayName: '  Maya  ',
      email: '  Maya@Example.COM ',
    });
    expect(parsed.displayName).toBe('Maya');
    expect(parsed.email).toBe('maya@example.com');
  });

  it('does not touch the password (no trimming)', () => {
    expect(registerSchema.parse({ ...valid, password: ' cookie123 ' }).password).toBe(
      ' cookie123 ',
    );
  });

  it.each([
    ['too short', 'M'],
    ['only spaces', '   '],
    ['too long', 'x'.repeat(51)],
    ['not a string', 42],
  ])('rejects a name that is %s', (_label, displayName) => {
    expect(messagesFor({ ...valid, displayName }).displayName).toBe(
      'Name must be 2–50 characters.',
    );
  });

  it.each(['', 'maya', 'maya@', '@example.com', `${'a'.repeat(250)}@example.com`])(
    'rejects the email %j',
    (email) => {
      expect(messagesFor({ ...valid, email }).email).toBe('Enter a valid email address.');
    },
  );

  it.each([
    ['7 characters', 'abcde12'],
    ['no digit', 'abcdefgh'],
    ['no letter', '12345678'],
    ['73 characters', `a1${'x'.repeat(71)}`],
    ['over 72 bytes (36 two-byte characters + digit)', `${'é'.repeat(36)}1`],
    ['not a string', 12345678],
  ])('rejects a password with %s', (_label, password) => {
    expect(messagesFor({ ...valid, password }).password).toBe(PASSWORD_RULE_MESSAGE);
  });

  it('reports one message per missing field', () => {
    const messages = messagesFor({});
    expect(Object.keys(messages).sort()).toEqual(['displayName', 'email', 'password']);
  });

  it.each([{ role: 'ADMIN' }, { confirmPassword: 'cookie123' }, { id: 'abc' }])(
    'rejects the unknown field %j',
    (extra) => {
      expect(registerSchema.safeParse({ ...valid, ...extra }).success).toBe(false);
    },
  );

  it('rejects a body that is not an object', () => {
    expect(registerSchema.safeParse(null).success).toBe(false);
    expect(registerSchema.safeParse('x').success).toBe(false);
  });
});
