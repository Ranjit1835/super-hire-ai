import { beforeEach, describe, expect, it } from "vitest";
import { captureReferralCode, clearReferralCode, pendingReferralCode } from "./referral";
import { summarise } from "@/components/ReferralWidget";

describe("referral link capture", () => {
  beforeEach(() => localStorage.clear());
  it("keeps a valid ?ref code, upper-cased", () => {
    captureReferralCode("?ref=ab12cd34&utm_source=referral");
    expect(pendingReferralCode()).toBe("AB12CD34");
  });
  it("ignores junk codes", () => {
    captureReferralCode("?ref=<script>");
    expect(pendingReferralCode()).toBeNull();
  });
  it("forgets a code after 30 days", () => {
    captureReferralCode("?ref=AB12CD34");
    expect(pendingReferralCode(Date.now() + 31 * 86_400_000)).toBeNull();
  });
  it("clears", () => {
    captureReferralCode("?ref=AB12CD34");
    clearReferralCode();
    expect(pendingReferralCode()).toBeNull();
  });
});

describe("referral earnings summary", () => {
  it("splits held earnings into waiting and available by the 30-day date", () => {
    const now = Date.parse("2026-12-31T00:00:00Z");
    const t = summarise([
      { currency: "INR", amount: 12475, status: "held", available_at: "2026-12-01T00:00:00Z" },
      { currency: "INR", amount: 7475, status: "held", available_at: "2027-01-15T00:00:00Z" },
      { currency: "INR", amount: 5000, status: "paid", available_at: "2026-10-01T00:00:00Z" },
      { currency: "USD", amount: 599, status: "requested", available_at: "2026-11-01T00:00:00Z" },
    ], now);
    expect(t.INR).toEqual({ waiting: 7475, available: 12475, requested: 0, paid: 5000 });
    expect(t.USD.requested).toBe(599);
  });
});
