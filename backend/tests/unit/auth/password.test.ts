import {
  checkPasswordStrength,
  hashPassword,
  utf8ByteLength,
  verifyPassword,
} from '../../../src/modules/auth/password';

describe('checkPasswordStrength', () => {
  it.each([
    ['cookie123', true],
    ['abcdefg1', true], // exactly 8 characters
    ['pässwörd1', true], // non-ASCII letters count
    ['كلمة1234مرور', true], // Arabic letters and ASCII digits
    ['abc1234', false], // 7 characters
    ['abcdefgh', false], // no digit
    ['12345678', false], // no letter
    ['', false],
    ['a1' + 'x'.repeat(70), true], // exactly 72 bytes
    ['a1' + 'x'.repeat(71), false], // 73 bytes
  ])('%j -> %s', (password, expected) => {
    expect(checkPasswordStrength(password)).toBe(expected);
  });

  it('counts bytes, not characters: 40 two-byte letters plus a digit is too long', () => {
    const password = '1' + 'é'.repeat(40);
    expect(password.length).toBe(41);
    expect(utf8ByteLength(password)).toBe(81);
    expect(checkPasswordStrength(password)).toBe(false);
  });

  it('accepts multi-byte passwords that fit in 72 bytes', () => {
    const password = '1' + 'é'.repeat(35); // 1 + 70 = 71 bytes
    expect(utf8ByteLength(password)).toBe(71);
    expect(checkPasswordStrength(password)).toBe(true);
  });
});

describe('hashPassword / verifyPassword', () => {
  it('hashes to something other than the password and verifies it', async () => {
    const hash = await hashPassword('cookie123', 4);
    expect(hash).not.toBe('cookie123');
    expect(hash).toMatch(/^\$2[aby]\$04\$/);
    await expect(verifyPassword('cookie123', hash)).resolves.toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword('cookie123', 4);
    await expect(verifyPassword('cookie124', hash)).resolves.toBe(false);
  });

  it('produces a different hash each time (random salt)', async () => {
    const [a, b] = await Promise.all([hashPassword('cookie123', 4), hashPassword('cookie123', 4)]);
    expect(a).not.toBe(b);
  });

  it('never matches a password longer than 72 bytes, even if its first 72 bytes are right', async () => {
    const base = `a1${'x'.repeat(70)}`;
    const hash = await hashPassword(base, 4);
    await expect(verifyPassword(base, hash)).resolves.toBe(true);
    await expect(verifyPassword(`${base}extra`, hash)).resolves.toBe(false);
  });

  it('returns false instead of throwing for a malformed hash', async () => {
    await expect(verifyPassword('cookie123', 'not-a-bcrypt-hash')).resolves.toBe(false);
  });
});
