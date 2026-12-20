import { z } from 'zod';
import { PASSWORD_RULE_MESSAGE, checkPasswordStrength } from './password';

const EMAIL_MESSAGE = 'Enter a valid email address.';
const NAME_MESSAGE = 'Name must be 2–50 characters.';

/** trim + lower-case first, then validate, so "  Maya@Example.com " is stored as "maya@example.com". */
const email = z
  .string(EMAIL_MESSAGE)
  .trim()
  .toLowerCase()
  .max(254, EMAIL_MESSAGE)
  .pipe(z.email(EMAIL_MESSAGE));

/** Strict: unknown keys (for example `role`) are rejected, so nobody can sign up as an ADMIN. */
export const registerSchema = z.strictObject({
  displayName: z.string(NAME_MESSAGE).trim().min(2, NAME_MESSAGE).max(50, NAME_MESSAGE),
  email,
  password: z.string(PASSWORD_RULE_MESSAGE).refine(checkPasswordStrength, PASSWORD_RULE_MESSAGE),
});

export type RegisterInput = z.infer<typeof registerSchema>;
