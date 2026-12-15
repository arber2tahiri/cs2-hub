import { describe, expect, it } from "vitest";
import {
  emailSchema,
  loginSchema,
  notificationPreferencesSchema,
  passwordSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/auth/validation";

describe("emailSchema", () => {
  it("normalises valid e-mail addresses", () => {
    expect(emailSchema.parse("  USER@Example.COM ")).toBe("user@example.com");
  });

  it("rejects invalid addresses", () => {
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(emailSchema.safeParse("").success).toBe(false);
    expect(emailSchema.safeParse("a@b").success).toBe(false);
  });
});

describe("passwordSchema", () => {
  it("accepts strong passwords", () => {
    expect(passwordSchema.safeParse("correct-horse-1").success).toBe(true);
    expect(passwordSchema.safeParse("abcdefghij1").success).toBe(true);
  });

  it("requires length, a letter and a number", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("abcdefghijk").success).toBe(false);
    expect(passwordSchema.safeParse("1234567890").success).toBe(false);
  });
});

describe("registerSchema", () => {
  const valid = {
    displayName: "Arber",
    email: "arber@example.com",
    password: "supersecret1",
    confirmPassword: "supersecret1",
  };

  it("accepts a valid registration", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("reports mismatched passwords on the confirm field", () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: "different1" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toContain("Passwords do not match.");
    }
  });

  it("rejects too-short display names", () => {
    expect(registerSchema.safeParse({ ...valid, displayName: "A" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires a password", () => {
    const result = loginSchema.safeParse({ email: "a@example.com", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("requires a token and matching passwords", () => {
    expect(
      resetPasswordSchema.safeParse({
        token: "x".repeat(20),
        password: "newpassword1",
        confirmPassword: "newpassword1",
      }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        token: "short",
        password: "newpassword1",
        confirmPassword: "newpassword1",
      }).success,
    ).toBe(false);
  });
});

describe("notificationPreferencesSchema", () => {
  it("applies defaults", () => {
    const parsed = notificationPreferencesSchema.parse({});
    expect(parsed.leadMinutes).toBe(30);
    expect(parsed.matchStart).toBe(false);
  });

  it("bounds lead time", () => {
    expect(notificationPreferencesSchema.safeParse({ leadMinutes: 1 }).success).toBe(false);
    expect(notificationPreferencesSchema.safeParse({ leadMinutes: 1441 }).success).toBe(false);
    expect(notificationPreferencesSchema.safeParse({ leadMinutes: 60 }).success).toBe(true);
  });
});
