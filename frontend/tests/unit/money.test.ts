import { describe, expect, it } from "vitest";

import { daysLeft, formatMinor, remainingMinor } from "@/lib/money/format";

describe("formatMinor", () => {
  it("formats minor units as whole currency", () => {
    expect(formatMinor("12345600", "NGN")).toContain("123,456");
    expect(formatMinor("12345600", "NGN")).toContain("₦");
    expect(formatMinor(250000n, "USD")).toBe("$2,500");
    expect(formatMinor("99", "GBP")).toBe("£0");
  });

  it("handles amounts past Number.MAX_SAFE_INTEGER kobo without throwing", () => {
    expect(() => formatMinor("900719925474099100", "NGN")).not.toThrow();
  });
});

describe("remainingMinor", () => {
  it("never goes negative when a need is over-funded", () => {
    expect(remainingMinor("100000", "40000")).toBe(60000n);
    expect(remainingMinor("100000", "100000")).toBe(0n);
    expect(remainingMinor("100000", "150000")).toBe(0n);
  });
});

describe("daysLeft", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  it("rounds part days up", () => {
    expect(daysLeft("2027-01-11T00:00:00Z", now)).toBe(1);
    expect(daysLeft("2027-01-20T12:00:00Z", now)).toBe(10);
  });
  it("returns null when there is no deadline", () => {
    expect(daysLeft(null, now)).toBeNull();
  });
});
