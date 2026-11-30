import { z } from 'zod';

/** Passwords that are on every attacker's first list (8+ characters; shorter ones fail the length rule). */
const COMMON = new Set([
  '12345678', '123456789', '1234567890', '0123456789', '987654321', '9876543210', '123123123', '12341234', '11111111',
  '00000000', '88888888', '12121212', '11223344', '1q2w3e4r', '1qaz2wsx', '1q2w3e4r5t', 'abcd1234', 'abc12345',
  'abcdefgh', 'asdfghjk', 'asdfghjkl', 'zxcvbnm1', 'qwertyui', 'qwertyuiop', 'qwerty12', 'qwerty123', 'qazwsxedc',
  'iloveyou', 'iloveyou1', 'sunshine', 'princess', 'football', 'baseball', 'superman', 'batman12', 'trustno1',
  'letmein1', 'welcome1', 'welcome123', 'admin123', 'administrator', 'changeme', 'changeme1', 'default123', 'master123',
  'monkey123', 'dragon123', 'shadow123', 'michael1', 'charlie1', 'jennifer', 'passw0rd', 'p@ssw0rd', 'p@ssword',
  'password', 'password1', 'password12', 'password123', 'password1234', 'password12345', 'pass1234', 'test1234',
  'india123', 'india@123', 'homewise', 'homewise1', 'homewise123', 'family123', 'house123',
]);

/** A common word followed only by digits and symbols (Welcome@2024, Password!!, Qwerty#1). */
const COMMON_WORD_WITH_TAIL = /^(password|passw0rd|p@ssword|p@ssw0rd|qwerty|qwertyuiop|letmein|welcome|admin|administrator|iloveyou|homewise|changeme|india)[^a-z]*$/;

/** True for passwords that are too easy to guess: a known common password, one repeated character, or a common word with digits tacked on. */
export function isCommonPassword(password: string): boolean {
  const lower = password.toLowerCase();
  return COMMON.has(lower) || /^(.)\1+$/.test(lower) || COMMON_WORD_WITH_TAIL.test(lower);
}

/** A new password: 8 to 128 characters and not a common one. */
export const newPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .refine((p) => !isCommonPassword(p), 'This password is too easy to guess. Choose a different one.');
