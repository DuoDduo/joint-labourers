import { describe, expect, it } from "vitest";

import { WELFARE_TIERS, interestMessage, pledge } from "@/config/welfare";

describe("welfare plan", () => {
  it("prices each tier as the sum of its parts", () => {
    for (const t of Object.values(WELFARE_TIERS)) {
      expect(t.pillars.reduce((sum, p) => sum + p.annualUsd, 0)).toBe(t.annualUsd);
    }
  });

  it("matches the proposal's figures", () => {
    expect(pledge("shield", 1, "monthly", 1400)).toMatchObject({
      paymentUsd: 308.33,
      annualNgnMinor: "518000000",
      paymentNgnMinor: "43166667",
    });
    expect(pledge("anchor", 1, "monthly", 1400).paymentUsd).toBe(804.17);
    expect(pledge("shield", 200, "annually", 1400).annualUsdMinor).toBe("74000000");
    expect(pledge("anchor", 200, "annually", 1400).annualNgnMinor).toBe("270200000000");
    expect(pledge("anchor", 3, "quarterly", 1400)).toMatchObject({ paymentUsd: 7237.5, people: 18 });
  });

  it("only turns known choices into a message", () => {
    expect(interestMessage({ tier: "anchor", families: "3", frequency: "quarterly" })).toContain(
      "3 missionary families on the Sahel Anchor plan, paying quarterly",
    );
    expect(interestMessage({ tier: "gold", families: "3", frequency: "monthly" })).toBeUndefined();
    expect(interestMessage({ tier: "shield", families: "51", frequency: "monthly" })).toBeUndefined();
    expect(interestMessage({ tier: "shield", families: "1.5", frequency: "monthly" })).toBeUndefined();
  });
});
