import { z } from 'zod';

// Sign-in checks only what the backend checks: a password is present. Password
// policy belongs to sign-up. Enforcing it here would lock out any existing
// account whose password doesn't meet the policy this client has today.
export const signInSchema = z.object({
  email: z.email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const signUpSchema = z.object({
  email: z.email('Please enter a valid email'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    // Backend rule: it rejects any username that isn't all lowercase.
    .refine(value => value === value.toLowerCase(), {
      error: 'Username must be lowercase',
    }),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    // The backend trims the password on register but not on login, so a
    // password with outer spaces would be stored trimmed and never match again.
    .refine(value => value === value.trim(), {
      error: 'Password cannot start or end with a space',
    }),
});

export type SignInFormType = z.infer<typeof signInSchema>;
export type SignUpFormType = z.infer<typeof signUpSchema>;
