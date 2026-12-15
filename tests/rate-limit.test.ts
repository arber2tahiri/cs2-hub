import { describe, expect, it } from "vitest";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

describe("rateLimit", () => {
  it("allows requests up to the limit and blocks the rest", async () => {
    const key = `test-${Math.random()}`;
    const results = await Promise.all(
      Array.from({ length: 5 }, () => rateLimit(key, 3, 60_000)),
    );
    expect(results.filter((result) => result.success)).toHaveLength(3);
    expect(results.at(-1)?.success).toBe(false);
    expect(results.at(-1)?.remaining).toBe(0);
  });

  it("keeps buckets independent", async () => {
    const a = await rateLimit(`a-${Math.random()}`, 1, 60_000);
    const b = await rateLimit(`b-${Math.random()}`, 1, 60_000);
    expect(a.success).toBe(true);
    expect(b.success).toBe(true);
  });

  it("resets after the window expires", async () => {
    const key = `reset-${Math.random()}`;
    expect((await rateLimit(key, 1, 20)).success).toBe(true);
    expect((await rateLimit(key, 1, 20)).success).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect((await rateLimit(key, 1, 20)).success).toBe(true);
  });
});

describe("getClientIp", () => {
  it("prefers the first forwarded address", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" });
    expect(getClientIp(headers)).toBe("203.0.113.1");
  });

  it("falls back to x-real-ip and unknown", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
