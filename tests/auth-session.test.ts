import { afterEach, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import { pandascore } from "@/lib/providers/pandascore";

describe("password hashing", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("CounterStrike2!");
    expect(hash).not.toBe("CounterStrike2!");
    expect(await verifyPassword("CounterStrike2!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword1", hash)).toBe(false);
  });
});

describe("pandascore provider adapter", () => {
  const prevToken = process.env.PANDASCORE_API_TOKEN;

  afterEach(() => {
    if (prevToken === undefined) delete process.env.PANDASCORE_API_TOKEN;
    else process.env.PANDASCORE_API_TOKEN = prevToken;
  });

  it("reports configuration status accurately and keeps capabilities honest", () => {
    delete process.env.PANDASCORE_API_TOKEN;
    expect(pandascore.isConfigured()).toBe(false);
    expect(pandascore.capabilities.liveScores).toBe(true);
    expect(pandascore.capabilities.realtime).toBe("polling");

    process.env.PANDASCORE_API_TOKEN = "test-token";
    expect(pandascore.isConfigured()).toBe(true);
  });
});
