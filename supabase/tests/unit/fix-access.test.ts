import { describe, expect, it } from "vitest";
import { userCanFix } from "../../functions/_shared/fix-access";

const now = new Date("2026-11-30T00:00:00Z");
const later = "2027-01-01T00:00:00Z";
const earlier = "2026-01-01T00:00:00Z";

describe("userCanFix (enforced inside fix-resume)", () => {
  it("allows a paid analysis", () => expect(userCanFix(null, { is_paid_fix_unlocked: true }, now)).toBe(true));
  it("allows an active Unlimited plan", () => expect(userCanFix({ plan_type: "UNLIMITED", plan_expiry_date: later }, {}, now)).toBe(true));
  it("allows active early-bird access", () => expect(userCanFix({ early_bird_active: true, early_bird_expiry_date: later }, {}, now)).toBe(true));
  it("refuses a free user", () => expect(userCanFix({ plan_type: "FREE" }, { is_paid_fix_unlocked: false }, now)).toBe(false));
  it("refuses an expired plan", () => expect(userCanFix({ plan_type: "UNLIMITED", plan_expiry_date: earlier }, {}, now)).toBe(false));
  it("refuses when the analysis isn't the user's", () => expect(userCanFix({ plan_type: "UNLIMITED", plan_expiry_date: later }, null, now)).toBe(false));
});
