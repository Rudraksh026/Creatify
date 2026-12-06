import { z } from "zod";

const email = z.string().min(1, "Enter your email address").email("Enter a valid email address");

export const passwordRules = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Z]/, "Add an upper case letter")
  .regex(/[a-z]/, "Add a lower case letter")
  .regex(/[0-9]/, "Add a number");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
  remember: z.boolean(),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name"),
    email,
    password: passwordRules,
    confirm: z.string().min(1, "Confirm your password"),
    terms: z.boolean().refine((v) => v, "Accept the terms to continue"),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password: passwordRules, confirm: z.string().min(1, "Confirm your new password") })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
});

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: passwordRules,
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
