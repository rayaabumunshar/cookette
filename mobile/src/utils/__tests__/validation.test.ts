import {
  MESSAGES,
  parseIngredients,
  utf8ByteLength,
  validateLogin,
  validateRecipe,
  validateRegister,
  validateRegisterForm,
} from '../validation';

const validRegister = { displayName: 'Raya', email: 'raya@example.com', password: 'secret123' };

describe('validateRegister', () => {
  it('accepts valid input', () => {
    expect(validateRegister(validRegister)).toEqual({});
  });

  it('rejects names outside 2–50 characters (after trimming)', () => {
    expect(validateRegister({ ...validRegister, displayName: ' a ' }).displayName).toBe(
      MESSAGES.displayName,
    );
    expect(validateRegister({ ...validRegister, displayName: 'x'.repeat(51) }).displayName).toBe(
      MESSAGES.displayName,
    );
    expect(validateRegister({ ...validRegister, displayName: 'ab' }).displayName).toBeUndefined();
    expect(
      validateRegister({ ...validRegister, displayName: 'x'.repeat(50) }).displayName,
    ).toBeUndefined();
  });

  it.each(['', 'raya', 'raya@', '@example.com', 'raya@example', 'ra ya@example.com'])(
    'rejects the invalid email %p',
    (email) => {
      expect(validateRegister({ ...validRegister, email }).email).toBe(MESSAGES.email);
    },
  );

  it('accepts an email with surrounding spaces and capitals', () => {
    expect(
      validateRegister({ ...validRegister, email: '  Raya@Example.COM ' }).email,
    ).toBeUndefined();
  });

  it('rejects an email longer than 254 characters', () => {
    const email = `${'a'.repeat(250)}@b.co`;
    expect(validateRegister({ ...validRegister, email }).email).toBe(MESSAGES.email);
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(validateRegister({ ...validRegister, password: 'abc123' }).password).toBe(
      MESSAGES.passwordRegister,
    );
  });

  it('requires at least one letter and at least one digit', () => {
    expect(validateRegister({ ...validRegister, password: 'abcdefgh' }).password).toBe(
      MESSAGES.passwordRegister,
    );
    expect(validateRegister({ ...validRegister, password: '12345678' }).password).toBe(
      MESSAGES.passwordRegister,
    );
  });

  it('accepts a password of exactly 72 bytes and rejects 73', () => {
    expect(
      validateRegister({ ...validRegister, password: `a1${'x'.repeat(70)}` }).password,
    ).toBeUndefined();
    expect(validateRegister({ ...validRegister, password: `a1${'x'.repeat(71)}` }).password).toBe(
      MESSAGES.passwordRegister,
    );
  });

  it('counts UTF-8 bytes, not characters (bcrypt limit)', () => {
    // 40 Arabic letters are 40 characters but 80 bytes.
    const arabic = `${'ب'.repeat(40)}1`;
    expect(arabic.length).toBeLessThanOrEqual(72);
    expect(validateRegister({ ...validRegister, password: arabic }).password).toBe(
      MESSAGES.passwordRegister,
    );
  });

  it('reports every failing field at once', () => {
    const errors = validateRegister({ displayName: '', email: 'x', password: '' });
    expect(Object.keys(errors).sort()).toEqual(['displayName', 'email', 'password']);
  });
});

describe('validateRegisterForm', () => {
  const valid = { ...validRegister, confirmPassword: 'secret123' };

  it('accepts valid input with a matching confirmation', () => {
    expect(validateRegisterForm(valid)).toEqual({});
  });

  it('reports a mismatching confirmation on the confirmation field', () => {
    expect(validateRegisterForm({ ...valid, confirmPassword: 'secret124' })).toEqual({
      confirmPassword: MESSAGES.passwordsMatch,
    });
  });

  it('flags an empty confirmation when a password was typed', () => {
    expect(validateRegisterForm({ ...valid, confirmPassword: '' }).confirmPassword).toBe(
      MESSAGES.passwordsMatch,
    );
  });

  it('includes the usual field errors and still checks the confirmation', () => {
    const errors = validateRegisterForm({
      displayName: '',
      email: 'nope',
      password: 'short',
      confirmPassword: 'different',
    });
    expect(Object.keys(errors).sort()).toEqual([
      'confirmPassword',
      'displayName',
      'email',
      'password',
    ]);
  });

  it('flags every empty field when the form is submitted blank', () => {
    const errors = validateRegisterForm({
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
    });
    expect(Object.keys(errors).sort()).toEqual(['displayName', 'email', 'password']);
  });
});

describe('utf8ByteLength', () => {
  it('counts 1, 2, 3 and 4 byte characters', () => {
    expect(utf8ByteLength('a')).toBe(1);
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength('ب')).toBe(2);
    expect(utf8ByteLength('€')).toBe(3);
    expect(utf8ByteLength('😀')).toBe(4);
  });
});

describe('validateLogin', () => {
  it('accepts an email and any non-empty password', () => {
    expect(validateLogin({ email: 'raya@example.com', password: 'x' })).toEqual({});
  });

  it('requires a valid email and a password', () => {
    expect(validateLogin({ email: 'nope', password: '' })).toEqual({
      email: MESSAGES.email,
      password: MESSAGES.passwordLogin,
    });
  });

  it('does not apply the register password-strength rule to login', () => {
    expect(validateLogin({ email: 'raya@example.com', password: 'abc' }).password).toBeUndefined();
  });
});

describe('parseIngredients', () => {
  it('splits on lines, trims, and drops blank lines', () => {
    expect(parseIngredients('  2 eggs \n\n1 cup flour\r\n   \nsalt')).toEqual([
      '2 eggs',
      '1 cup flour',
      'salt',
    ]);
  });

  it('returns an empty list for empty text', () => {
    expect(parseIngredients('  \n ')).toEqual([]);
  });
});

describe('validateRecipe', () => {
  const valid = { title: 'Soup', ingredients: ['water'], instructions: 'Boil.' };

  it('accepts a valid recipe', () => {
    expect(validateRecipe(valid)).toEqual({});
  });

  it('requires a title of 1–100 characters', () => {
    expect(validateRecipe({ ...valid, title: '   ' }).title).toBe(MESSAGES.title);
    expect(validateRecipe({ ...valid, title: 'x'.repeat(101) }).title).toBe(MESSAGES.title);
    expect(validateRecipe({ ...valid, title: 'x'.repeat(100) }).title).toBeUndefined();
  });

  it('requires at least one non-blank ingredient', () => {
    expect(validateRecipe({ ...valid, ingredients: [] }).ingredients).toBe(
      MESSAGES.ingredientsEmpty,
    );
    expect(validateRecipe({ ...valid, ingredients: ['  ', ''] }).ingredients).toBe(
      MESSAGES.ingredientsEmpty,
    );
  });

  it('limits ingredients to 50 items of at most 200 characters', () => {
    const many = Array.from({ length: 51 }, (_, i) => `item ${i}`);
    expect(validateRecipe({ ...valid, ingredients: many }).ingredients).toBe(
      MESSAGES.ingredientsTooMany,
    );
    expect(validateRecipe({ ...valid, ingredients: ['x'.repeat(201)] }).ingredients).toBe(
      MESSAGES.ingredientTooLong,
    );
    expect(
      validateRecipe({ ...valid, ingredients: ['x'.repeat(200)] }).ingredients,
    ).toBeUndefined();
  });

  it('requires instructions of 1–5000 characters', () => {
    expect(validateRecipe({ ...valid, instructions: '  ' }).instructions).toBe(
      MESSAGES.instructionsEmpty,
    );
    expect(validateRecipe({ ...valid, instructions: 'x'.repeat(5001) }).instructions).toBe(
      MESSAGES.instructionsTooLong,
    );
  });
});
