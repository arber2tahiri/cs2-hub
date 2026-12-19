import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  cn,
  countryFlag,
  hashString,
  initials,
  safeNumber,
  slugify,
  truncate,
} from "@/lib/utils";

describe("slugify", () => {
  it("creates URL-safe slugs", () => {
    expect(slugify("Natus Vincere")).toBe("natus-vincere");
    expect(slugify("Team Vitality")).toBe("team-vitality");
    expect(slugify("FaZe Clan!")).toBe("faze-clan");
  });

  it("strips diacritics and apostrophes", () => {
    expect(slugify("Na'Vi")).toBe("navi");
    expect(slugify("Café Équipe")).toBe("cafe-equipe");
  });

  it("collapses separators and trims dashes", () => {
    expect(slugify("  --A  B__C--  ")).toBe("a-b-c");
  });

  it("limits length", () => {
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(90);
  });
});

describe("initials", () => {
  it("uses the first two words", () => {
    expect(initials("Team Vitality")).toBe("TV");
    expect(initials("MOUZ")).toBe("M");
    expect(initials("  G2   Esports ")).toBe("GE");
  });
});

describe("safeNumber", () => {
  it("accepts finite numbers", () => {
    expect(safeNumber(42)).toBe(42);
    expect(safeNumber("3.5")).toBe(3.5);
    expect(safeNumber(-2)).toBe(-2);
  });

  it("rejects invalid values", () => {
    expect(safeNumber("")).toBeNull();
    expect(safeNumber("abc")).toBeNull();
    expect(safeNumber(Number.NaN)).toBeNull();
    expect(safeNumber(Infinity)).toBeNull();
    expect(safeNumber(null)).toBeNull();
    expect(safeNumber(undefined)).toBeNull();
  });
});

describe("truncate", () => {
  it("returns short strings unchanged", () => {
    expect(truncate("short", 20)).toBe("short");
  });

  it("adds an ellipsis when trimming", () => {
    expect(truncate("abcdefghij", 5)).toBe("abcde…");
  });
});

describe("absoluteUrl", () => {
  it("builds an absolute URL", () => {
    expect(absoluteUrl("/matches")).toMatch(/^https?:\/\/.+\/matches$/);
    expect(absoluteUrl("matches")).toMatch(/\/matches$/);
  });
});

describe("hashString", () => {
  it("is deterministic and stable", () => {
    expect(hashString("cs2")).toBe(hashString("cs2"));
    expect(hashString("cs2")).not.toBe(hashString("cs"));
  });
});

describe("cn", () => {
  it("merges conflicting tailwind classes", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm", false && "hidden", "font-bold")).toBe("text-sm font-bold");
  });
});

describe("countryFlag", () => {
  it("renders ISO alpha-2 codes as emoji flags", () => {
    expect(countryFlag("se")).toBe("🇸🇪");
    expect(countryFlag("FR")).toBe("🇫🇷");
  });

  it("returns null for missing or invalid codes", () => {
    expect(countryFlag(null)).toBeNull();
    expect(countryFlag("")).toBeNull();
    expect(countryFlag("SWE")).toBeNull();
    expect(countryFlag("12")).toBeNull();
  });
});
