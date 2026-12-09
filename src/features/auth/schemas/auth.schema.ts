import { z } from 'zod';
import { ruDictionary } from '@/lib/i18n/ru';
import type { Dictionary } from '@/lib/i18n/types';

function buildStrongPasswordSchema(
  messages: Dictionary['validation'],
  requiredMessage: string,
) {
  return z
    .string()
    .min(1, requiredMessage)
    .min(8, messages.passwordMin8)
    .max(128, messages.max128Chars)
    .regex(/^\S+$/, messages.passwordNoSpaces)
    .regex(/^[\x21-\x7E]+$/, messages.passwordLatinOnly)
    .regex(/[A-Z]/, messages.passwordUppercase)
    .regex(/[a-z]/, messages.passwordLowercase)
    .regex(/\d/, messages.passwordDigit);
}

export function buildLoginSchema(
  messages: Dictionary['validation'] = ruDictionary.validation,
) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .email(messages.emailInvalid)
      .max(255, messages.max255Chars),
    password: z
      .string()
      .min(1, messages.passwordRequired)
      .min(8, messages.passwordMin8)
      .max(128, messages.max128Chars)
      .regex(/^\S+$/, messages.passwordNoSpaces)
      .regex(/^[\x21-\x7E]+$/, messages.passwordLatinOnly),
  });
}

export function buildRegisterSchema(
  messages: Dictionary['validation'] = ruDictionary.validation,
) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, messages.nameRequired)
      .min(2, messages.minTwoChars)
      .max(120, messages.max120Chars),
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .email(messages.emailInvalid)
      .max(255, messages.max255Chars),
    password: buildStrongPasswordSchema(messages, messages.passwordRequired),
  });
}

export const loginSchema = buildLoginSchema();
export const registerSchema = buildRegisterSchema();

export function buildProfileSchema(
  messages: Dictionary['validation'] = ruDictionary.validation,
) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, messages.nameRequired)
      .min(2, messages.minTwoChars)
      .max(120, messages.max120Chars),
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .email(messages.emailInvalid)
      .max(255, messages.max255Chars),
  });
}

export function buildChangePasswordSchema(
  messages: Dictionary['validation'] = ruDictionary.validation,
) {
  return z
    .object({
      currentPassword: z
        .string()
        .min(1, messages.currentPasswordRequired)
        .min(8, messages.passwordMin8)
        .max(128, messages.max128Chars)
        .regex(/^\S+$/, messages.passwordNoSpaces)
        .regex(/^[\x21-\x7E]+$/, messages.passwordLatinOnly),
      newPassword: buildStrongPasswordSchema(
        messages,
        messages.newPasswordRequired,
      ),
      confirmPassword: z
        .string()
        .min(1, messages.confirmPasswordRequired)
        .max(128, messages.max128Chars),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: messages.passwordsDoNotMatch,
      path: ['confirmPassword'],
    });
}

export const profileSchema = buildProfileSchema();
export const changePasswordSchema = buildChangePasswordSchema();

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
