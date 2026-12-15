import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(3, "Enter your e-mail address.")
  .max(254)
  .email("Enter a valid e-mail address.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(128, "Password is too long.")
  .regex(/[a-zA-Z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters.")
      .max(40, "Display name is too long."),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const notificationPreferencesSchema = z.object({
  matchStart: z.coerce.boolean().default(false),
  matchResults: z.coerce.boolean().default(false),
  tournamentUpdates: z.coerce.boolean().default(false),
  favoriteNews: z.coerce.boolean().default(false),
  emailEnabled: z.coerce.boolean().default(false),
  pushEnabled: z.coerce.boolean().default(false),
  leadMinutes: z.coerce.number().int().min(5).max(1440).default(30),
});

export type AuthState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
  devResetUrl?: string;
};
