"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  createSession,
  destroySession,
  hashPassword,
  issuePasswordResetToken,
  consumePasswordResetToken,
  revokeAllSessions,
  verifyPassword,
} from "@/lib/auth/session";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthState,
} from "@/lib/auth/validation";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { absoluteUrl } from "@/lib/utils";

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  return "/";
}

function fieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }): AuthState {
  return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: error.flatten().fieldErrors };
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const limit = await rateLimit(`register:${ip}`, 8, 10 * 60_000);
  if (!limit.success) {
    return { status: "error", message: "Too many attempts. Please try again in a few minutes." };
  }

  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);
  const { displayName, email, password } = parsed.data;

  const db = await getDb();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(sql`lower(${users.email})`, email))
    .limit(1);
  if (existing.length > 0) {
    return {
      status: "error",
      message: "An account with this e-mail already exists.",
      fieldErrors: { email: ["This e-mail is already registered."] },
    };
  }

  const passwordHash = await hashPassword(password);
  const inserted = await db
    .insert(users)
    .values({ email, displayName, passwordHash })
    .returning({ id: users.id });
  const user = inserted[0];
  if (!user) return { status: "error", message: "Could not create your account. Please try again." };

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const limit = await rateLimit(`login:${ip}`, 12, 5 * 60_000);
  if (!limit.success) {
    return { status: "error", message: "Too many sign-in attempts. Please wait a few minutes." };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const db = await getDb();
  const rows = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(sql`lower(${users.email})`, parsed.data.email))
    .limit(1);

  const account = rows[0];
  if (!account || !(await verifyPassword(parsed.data.password, account.passwordHash))) {
    return { status: "error", message: "Incorrect e-mail or password." };
  }

  await createSession(account.id);
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const limit = await rateLimit(`forgot:${ip}`, 6, 15 * 60_000);
  if (!limit.success) return { status: "error", message: "Too many requests. Please try again later." };

  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return fieldErrors(parsed.error);

  const db = await getDb();
  const rows = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(eq(sql`lower(${users.email})`, parsed.data.email))
    .limit(1);

  const generic: AuthState = {
    status: "success",
    message: "If an account exists for that address, a reset link has been sent.",
  };
  const account = rows[0];
  if (!account) return generic;

  const { token } = await issuePasswordResetToken(account.id);
  const resetUrl = absoluteUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  const result = await sendEmail({
    to: account.email,
    subject: "Reset your CS2 HUB password",
    text: `Reset your password: ${resetUrl}\n\nThis link expires in 1 hour. If you did not request it, you can ignore this e-mail.`,
    html: `<p>Reset your CS2 HUB password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in 1 hour. If you did not request it, you can ignore this e-mail.</p>`,
  });

  if (!result.delivered && process.env.NODE_ENV !== "production") {
    return {
      status: "success",
      message:
        "E-mail delivery is not configured locally. Use the development reset link below (this is never shown in production).",
      devResetUrl: resetUrl,
    };
  }
  return generic;
}

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const limit = await rateLimit(`reset:${ip}`, 10, 15 * 60_000);
  if (!limit.success) return { status: "error", message: "Too many requests. Please try again later." };

  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return fieldErrors(parsed.error);

  const record = await consumePasswordResetToken(parsed.data.token);
  if (!record) {
    return { status: "error", message: "This reset link is invalid or has expired. Request a new one." };
  }

  const db = await getDb();
  const passwordHash = await hashPassword(parsed.data.password);
  await db
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, record.userId));
  await revokeAllSessions(record.userId);
  redirect("/login?reset=1");
}

