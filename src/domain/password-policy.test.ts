import { describe, expect, it } from 'vitest';
import { isCommonPassword, newPasswordSchema } from './password-policy.js';

describe('isCommonPassword (BUG-012)', () => {
  it('rejects well-known passwords, in any letter case', () => {
    for (const p of ['password', 'Password123', 'PASSWORD1', '12345678', 'qwerty123', 'iloveyou', 'P@ssw0rd', 'HomeWise123']) {
      expect(isCommonPassword(p), p).toBe(true);
    }
  });

  it('rejects a common word with only digits and symbols added', () => {
    for (const p of ['Welcome@2024', 'Password!!2026', 'qwerty#1', 'Admin@12345', 'LetMeIn99', 'Passw0rd!!']) {
      expect(isCommonPassword(p), p).toBe(true);
    }
  });

  it('rejects one repeated character', () => {
    expect(isCommonPassword('aaaaaaaa')).toBe(true);
    expect(isCommonPassword('99999999999')).toBe(true);
  });

  it('accepts ordinary strong passwords, including ones that merely contain a common word', () => {
    for (const p of ['Str0ng!Passw0rd', 'correct horse battery staple', 'Tr1cky-Harbour-77', 'MyPasswordManagerKey9x', 'blue-Heron-4-lake']) {
      expect(isCommonPassword(p), p).toBe(false);
    }
  });
});

describe('newPasswordSchema', () => {
  it('keeps the length rules and adds the common-password message', () => {
    expect(newPasswordSchema.safeParse('short1').success).toBe(false);
    expect(newPasswordSchema.safeParse('x'.repeat(129)).success).toBe(false);
    const common = newPasswordSchema.safeParse('password123');
    expect(common.success).toBe(false);
    expect(!common.success && common.error.issues[0]!.message).toMatch(/too easy to guess/);
    expect(newPasswordSchema.safeParse('Str0ng!Passw0rd').success).toBe(true);
  });
});
