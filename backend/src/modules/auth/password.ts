import bcrypt from 'bcryptjs';

/** Shown to the user when a password is rejected; identical to the mobile app's wording. */
export const PASSWORD_RULE_MESSAGE =
  'Password must be 8–72 characters and include a letter and a number.';

const MAX_PASSWORD_BYTES = 72;

/** bcrypt only reads the first 72 BYTES, so the limit is on UTF-8 bytes, not characters. */
export function utf8ByteLength(value: string): number {
  return Buffer.byteLength(value, 'utf8');
}

/** 8+ characters, at most 72 UTF-8 bytes, at least one letter and one digit (any script). */
export function checkPasswordStrength(password: string): boolean {
  return (
    password.length >= 8 &&
    utf8ByteLength(password) <= MAX_PASSWORD_BYTES &&
    /\p{L}/u.test(password) &&
    /\p{Nd}/u.test(password)
  );
}

export function hashPassword(password: string, rounds: number): Promise<string> {
  return bcrypt.hash(password, rounds);
}

/**
 * Never throws. A password longer than 72 bytes can never match, because bcrypt would silently ignore
 * everything after byte 72 and "correct-password + anything" would otherwise log in.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (utf8ByteLength(password) > MAX_PASSWORD_BYTES) return false;
  try {
    return await bcrypt.compare(password, hash);
  } catch {
    return false;
  }
}
