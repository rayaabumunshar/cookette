import type { LoginRequest, RecipeInput, RegisterRequest } from '../api/types';

// Mirrors the backend Zod rules (00 §7). The server stays the source of truth; these give instant feedback.
export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export const MESSAGES = {
  displayName: 'Name must be 2–50 characters.',
  email: 'Enter a valid email address.',
  passwordRegister: 'Password must be 8–72 characters and include a letter and a number.',
  passwordLogin: 'Password is required.',
  title: 'Title is required (max 100 characters).',
  ingredientsEmpty: 'Add at least one ingredient.',
  ingredientsTooMany: 'Use at most 50 ingredients.',
  ingredientTooLong: 'Each ingredient must be 200 characters or fewer.',
  instructionsEmpty: 'Instructions are required.',
  instructionsTooLong: 'Instructions must be 5000 characters or fewer.',
  passwordsMatch: 'Passwords do not match.',
  emailTaken: 'An account with this email already exists.',
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Length of a string in UTF-8 bytes. bcrypt only reads the first 72 bytes, so the server limits bytes, not characters. */
export function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (const char of value) {
    const code = char.codePointAt(0) as number;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** One ingredient per line; blank lines are dropped. */
export function parseIngredients(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function validateRegister(
  input: RegisterRequest,
): FieldErrors<'displayName' | 'email' | 'password'> {
  const errors: FieldErrors<'displayName' | 'email' | 'password'> = {};

  const name = input.displayName.trim();
  if (name.length < 2 || name.length > 50) errors.displayName = MESSAGES.displayName;

  const email = input.email.trim();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = MESSAGES.email;

  const password = input.password;
  const strongEnough = /\p{L}/u.test(password) && /\p{Nd}/u.test(password);
  if (password.length < 8 || utf8ByteLength(password) > 72 || !strongEnough) {
    errors.password = MESSAGES.passwordRegister;
  }

  return errors;
}

/** Registration form = the API request plus a confirmation that never leaves the phone. */
export type RegisterFormValues = RegisterRequest & { confirmPassword: string };
export type RegisterFormField = 'displayName' | 'email' | 'password' | 'confirmPassword';

export function validateRegisterForm(values: RegisterFormValues): FieldErrors<RegisterFormField> {
  const errors: FieldErrors<RegisterFormField> = validateRegister({
    displayName: values.displayName,
    email: values.email,
    password: values.password,
  });
  if (values.confirmPassword !== values.password) errors.confirmPassword = MESSAGES.passwordsMatch;
  return errors;
}

export function validateLogin(input: LoginRequest): FieldErrors<'email' | 'password'> {
  const errors: FieldErrors<'email' | 'password'> = {};

  const email = input.email.trim();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = MESSAGES.email;
  if (input.password.length === 0) errors.password = MESSAGES.passwordLogin;

  return errors;
}

export function validateRecipe(
  input: RecipeInput,
): FieldErrors<'title' | 'ingredients' | 'instructions'> {
  const errors: FieldErrors<'title' | 'ingredients' | 'instructions'> = {};

  const title = input.title.trim();
  if (title.length < 1 || title.length > 100) errors.title = MESSAGES.title;

  const ingredients = input.ingredients
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  if (ingredients.length === 0) errors.ingredients = MESSAGES.ingredientsEmpty;
  else if (ingredients.length > 50) errors.ingredients = MESSAGES.ingredientsTooMany;
  else if (ingredients.some((item) => item.length > 200))
    errors.ingredients = MESSAGES.ingredientTooLong;

  const instructions = input.instructions.trim();
  if (instructions.length < 1) errors.instructions = MESSAGES.instructionsEmpty;
  else if (instructions.length > 5000) errors.instructions = MESSAGES.instructionsTooLong;

  return errors;
}
