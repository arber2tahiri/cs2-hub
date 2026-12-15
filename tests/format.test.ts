import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatPrize,
  formatRating,
  formatTime,
  kdRatio,
  toDateInput,
} from "@/lib/format";

describe("formatDate", () => {
  it("returns TBD for empty or invalid values", () => {
    expect(formatDate(null)).toBe("TBD");
    expect(formatDate(undefined)).toBe("TBD");
    expect(formatDate("not-a-date")).toBe("TBD");
  });

  it("formats real dates", () => {
    expect(formatDate("2026-12-07T00:00:00.000Z")).toMatch(/2026/);
    expect(formatDateTime("2026-12-07T12:00:00.000Z")).toMatch(/2026/);
    expect(formatTime("2026-12-07T12:00:00.000Z")).toMatch(/\d/);
  });
});

describe("formatPrize", () => {
  it("labels missing prize pools honestly", () => {
    expect(formatPrize(null)).toBe("Not disclosed");
    expect(formatPrize(undefined)).toBe("Not disclosed");
  });

  it("formats millions, thousands and units", () => {
    expect(formatPrize(1_000_000)).toBe("$1M");
    expect(formatPrize(1_250_000)).toBe("$1.25M");
    expect(formatPrize(50_000)).toBe("$50K");
    expect(formatPrize(2_500)).toBe("$2.5K");
    expect(formatPrize(750)).toBe("$750");
  });
});

describe("number helpers", () => {
  it("never invents a value", () => {
    expect(formatNumber(null)).toBe("—");
    expect(formatRating(null)).toBe("—");
    expect(formatPercent(undefined)).toBe("—");
    expect(kdRatio(null, 10)).toBe("—");
    expect(kdRatio(10, 0)).toBe("—");
  });

  it("formats ratios and percentages", () => {
    expect(formatNumber(1234)).toMatch(/1[,.]?234/);
    expect(formatNumber(1.234, 1)).toMatch(/1[.,]2/);
    expect(formatRating(1.234)).toBe("1.23");
    expect(formatPercent(45.67)).toBe("45.7%");
    expect(formatPercent(50)).toBe("50%");
    expect(kdRatio(20, 10)).toBe("2.00");
  });
});

describe("toDateInput", () => {
  it("returns yyyy-mm-dd", () => {
    expect(toDateInput("2026-12-07T15:30:00.000Z")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
