"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import {
  destroySession,
  getCurrentUser,
  hashPassword,
  revokeAllSessions,
  verifyPassword,
} from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { notificationPreferences, users } from "@/lib/db/schema";
import { passwordSchema } from "@/lib/auth/validation";

export type AccountState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

const profileSchema = z.object({
  displayName: z.string().trim().min(2, "At least 2 characters.").max(40, "Too long."),
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .url("Enter a valid URL.")
    .refine((value) => value.startsWith("https://"), "Only https image URLs are allowed.")
    .optional()
    .or(z.literal("")),
});

export async function updateProfileAction(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please sign in again." };

  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName"),
    avatarUrl: formData.get("avatarUrl") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const db = await getDb();
  await db
    .update(users)
    .set({
      displayName: parsed.data.displayName,
      avatarUrl: parsed.data.avatarUrl || null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));
  revalidatePath("/profile");
  return { status: "success", message: "Profile updated." };
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function changePasswordAction(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please sign in again." };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const db = await getDb();
  const rows = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  if (!rows[0] || !(await verifyPassword(parsed.data.currentPassword, rows[0].passwordHash))) {
    return {
      status: "error",
      message: "Your current password is incorrect.",
      fieldErrors: { currentPassword: ["Incorrect password."] },
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await db
    .update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, user.id));
  // Invalidate other sessions, then keep this tab signed in by re-issuing is
  // handled by the next login. We log the user out on purpose for safety.
  await revokeAllSessions(user.id);
  return {
    status: "success",
    message: "Password changed. For security, all sessions were signed out — please sign in again.",
  };
}

const prefsSchema = z.object({
  matchStart: z.coerce.boolean().default(false),
  matchResults: z.coerce.boolean().default(false),
  tournamentUpdates: z.coerce.boolean().default(false),
  favoriteNews: z.coerce.boolean().default(false),
  emailEnabled: z.coerce.boolean().default(false),
  pushEnabled: z.coerce.boolean().default(false),
  leadMinutes: z.coerce.number().int().min(5).max(1440).default(30),
});

export async function updateNotificationPreferencesAction(
  _prev: AccountState,
  formData: FormData,
): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Please sign in again." };

  const parsed = prefsSchema.safeParse({
    matchStart: formData.get("matchStart") === "on",
    matchResults: formData.get("matchResults") === "on",
    tournamentUpdates: formData.get("tournamentUpdates") === "on",
    favoriteNews: formData.get("favoriteNews") === "on",
    emailEnabled: formData.get("emailEnabled") === "on",
    pushEnabled: formData.get("pushEnabled") === "on",
    leadMinutes: formData.get("leadMinutes") ?? 30,
  });
  if (!parsed.success) {
    return { status: "error", message: "Please check your notification settings." };
  }

  const db = await getDb();
  await db
    .insert(notificationPreferences)
    .values({ userId: user.id, ...parsed.data, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: { ...parsed.data, updatedAt: new Date() },
    });
  revalidatePath("/profile");
  revalidatePath("/notifications");
  return { status: "success", message: "Notification preferences saved." };
}

export async function deleteAccountAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = await getDb();
  await destroySession();
  await db.delete(users).where(eq(users.id, user.id));
  await revokeAllSessions(user.id);
  redirect("/?deleted=1");
}
