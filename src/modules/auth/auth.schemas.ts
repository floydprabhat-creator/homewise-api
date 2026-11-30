import { z } from 'zod';
import { emailSchema } from '../../domain/common.schemas.js';
import { newPasswordSchema } from '../../domain/password-policy.js';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: emailSchema,
  password: newPasswordSchema,
  inviteToken: z.string().optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const passwordResetCodeSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code'),
  newPassword: newPasswordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PasswordResetCodeInput = z.infer<typeof passwordResetCodeSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
