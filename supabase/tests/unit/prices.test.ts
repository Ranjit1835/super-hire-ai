// The server charges supabase/functions/_shared/prices.ts; the site shows src/config/pricing.ts.
// They must never disagree, or a buyer is charged a different amount from the one on the button.
import { describe, expect, it } from "vitest";
import { INR_AMOUNTS, USD_AMOUNTS } from "../../functions/_shared/prices";
import { PRICING } from "../../../src/config/pricing";

describe("prices", () => {
  for (const [currency, server] of [["INR", INR_AMOUNTS], ["USD", USD_AMOUNTS]] as const) {
    it(`${currency}: every price shown is the price charged`, () => {
      const table = PRICING[currency] as unknown as Record<string, { amount: number } | string>;
      for (const [key, entry] of Object.entries(table)) {
        if (typeof entry === "string" || key === "UNLIMITED_STUDENT") continue; // a discount, applied in create-payment-order
        expect(server[key], `${currency} ${key}`).toBe(entry.amount);
      }
    });
  }
  it("USD prices on sale end in .99", () => {
    for (const k of ["RESUME_FIX", "PRO_MONTH", "PRO_STUDENT_MONTH", "INTERVIEW_PACK_5", "STUDIO_SINGLE", "STUDIO_WEEKLY", "STUDIO_YEARLY", "PROFILE_OPTIMIZATION", "AUTO_APPLY_STARTER", "AUTO_APPLY_PRO"]) {
      expect(USD_AMOUNTS[k] % 100, k).toBe(99);
    }
  });
});
