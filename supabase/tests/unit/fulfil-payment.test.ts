// @vitest-environment node
// Every product on sale must deliver something once paid for, whichever of verify-payment and the
// webhook gets there first. Interview and Combo buyers used to pay and receive nothing.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fulfilPayment, type FulfilablePayment } from "../../functions/_shared/fulfil-payment";
import { PAYMENT_TYPES } from "../../functions/_shared/prices";

type Row = Record<string, unknown>;

function fakeAdmin(failRpc = false) {
  const tables: Record<string, Row[]> = {
    payments: [{ id: "pay", fulfilled_at: null }],
    profiles: [{ user_id: "u", interview_credits: 0, total_payments: 0, plan_type: "FREE" }],
    resume_analyses: [{ id: "resume", is_paid_fix_unlocked: false }],
    resume_builders: [{ id: "build", is_paid: false }],
    guest_analyses: [{ id: "guest", fix_paid_at: null, expires_at: "2026-12-07T00:00:00.000Z" }],
    service_orders: [],
  };
  const from = (table: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    let patch: Row | null = null;
    const run = () => {
      const rows = tables[table].filter((r) => filters.every((f) => f(r)));
      if (patch) rows.forEach((r) => Object.assign(r, patch));
      return rows;
    };
    const q = {
      update(v: Row) { patch = v; return q; },
      insert(v: Row) { tables[table].push({ ...v }); return q; },
      select() { return q; },
      eq(c: string, v: unknown) { filters.push((r) => r[c] === v); return q; },
      is(c: string, v: unknown) { filters.push((r) => (r[c] ?? null) === v); return q; },
      single: async () => ({ data: run()[0] ?? null, error: null }),
      maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
      then(resolve: (v: { data: Row[]; error: null }) => void) { resolve({ data: run(), error: null }); },
    };
    return q;
  };
  const rpc = async (name: string, args: { p_user_id: string }) => {
    if (name === "record_referral_commission") { tables.payments[0].commission_recorded = true; return { data: null, error: null }; }
    if (failRpc) return { data: null, error: { message: "db down" } };
    expect(name).toBe("add_b2c_interview_credit");
    const profile = tables.profiles.find((p) => p.user_id === args.p_user_id)!;
    profile.interview_credits = (profile.interview_credits as number) + 1;
    return { data: null, error: null };
  };
  return { from, rpc, tables };
}

const paymentOf = (payment_type: string): FulfilablePayment => ({
  id: "pay", user_id: "u", payment_type, resume_analysis_id: "resume", resume_builder_id: "build",
});

describe("fulfilPayment — referrals", () => {
  it("records the referral commission after delivering", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("PRO_MONTH"));
    expect(admin.tables.payments[0].commission_recorded).toBe(true);
  });
});

describe("fulfilPayment — pricing v2", () => {
  const now = new Date("2026-11-30T00:00:00Z");

  it("gives Pro 30 days of early-bird access and plan PRO", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("PRO_MONTH"), now);
    expect(admin.tables.profiles[0]).toMatchObject({
      plan_type: "PRO", plan_expiry_date: "2026-12-30T00:00:00.000Z",
      early_bird_active: true, early_bird_expiry_date: "2026-12-30T00:00:00.000Z",
    });
  });

  it("adds 30 days to the end of an active Pro pass", async () => {
    const admin = fakeAdmin();
    Object.assign(admin.tables.profiles[0], { plan_type: "PRO", plan_expiry_date: "2026-12-10T00:00:00.000Z", early_bird_expiry_date: "2026-12-10T00:00:00.000Z" });
    await fulfilPayment(admin, paymentOf("PRO_STUDENT_MONTH"), now);
    expect(admin.tables.profiles[0].early_bird_expiry_date).toBe("2027-01-09T00:00:00.000Z");
  });

  it("never downgrades an active yearly Unlimited plan", async () => {
    const admin = fakeAdmin();
    Object.assign(admin.tables.profiles[0], { plan_type: "UNLIMITED", plan_expiry_date: "2027-06-01T00:00:00.000Z" });
    await fulfilPayment(admin, paymentOf("PRO_MONTH"), now);
    expect(admin.tables.profiles[0]).toMatchObject({ plan_type: "UNLIMITED", plan_expiry_date: "2027-06-01T00:00:00.000Z" });
  });

  it("gives the interview pack five credits", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("INTERVIEW_PACK_5"), now);
    expect(admin.tables.profiles[0].interview_credits).toBe(5);
  });

  it("opens a service order awaiting intake; auto-apply runs 30 days", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("AUTO_APPLY_STARTER"), now);
    expect(admin.tables.service_orders).toEqual([{
      user_id: "u", payment_id: "pay", service_type: "AUTO_APPLY_STARTER", status: "awaiting_intake",
      period_end: "2026-12-30T00:00:00.000Z",
    }]);
    const admin2 = fakeAdmin();
    await fulfilPayment(admin2, paymentOf("PROFILE_OPTIMIZATION"), now);
    expect(admin2.tables.service_orders[0]).toMatchObject({ service_type: "PROFILE_OPTIMIZATION", period_end: null });
  });
});

describe("fulfilPayment", () => {
  it("unlocks a guest's fix without touching any profile, and keeps the guest row 90 days", async () => {
    const admin = fakeAdmin();
    const guest: FulfilablePayment = { id: "pay", user_id: null, guest_analysis_id: "guest", payment_type: "RESUME_FIX" };
    expect(await fulfilPayment(admin, guest, new Date("2026-11-30T00:00:00Z"))).toBe(true);
    expect(admin.tables.guest_analyses[0]).toMatchObject({
      fix_paid_at: "2026-11-30T00:00:00.000Z", fix_payment_id: "pay", expires_at: "2027-02-28T00:00:00.000Z",
    });
    expect(admin.tables.profiles[0].total_payments).toBe(0);
    expect(admin.tables.resume_analyses[0].is_paid_fix_unlocked).toBe(false);
  });

  it("refuses a guest payment for anything but a fix, and releases the claim", async () => {
    const admin = fakeAdmin();
    const guest: FulfilablePayment = { id: "pay", user_id: null, guest_analysis_id: "guest", payment_type: "UNLIMITED_PLAN" };
    await expect(fulfilPayment(admin, guest)).rejects.toThrow(/nothing to unlock/);
    expect(admin.tables.payments[0].fulfilled_at).toBeNull();
  });

  it("gives an interview purchase one credit", async () => {
    const admin = fakeAdmin();
    expect(await fulfilPayment(admin, paymentOf("AI_INTERVIEW"))).toBe(true);
    expect(admin.tables.profiles[0].interview_credits).toBe(1);
    expect(admin.tables.resume_analyses[0].is_paid_fix_unlocked).toBe(false);
  });

  it("gives a combo both the resume fix and an interview", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("COMBO_PLAN"));
    expect(admin.tables.resume_analyses[0].is_paid_fix_unlocked).toBe(true);
    expect(admin.tables.profiles[0].interview_credits).toBe(1);
  });

  it("gives a resume fix no interview", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("RESUME_FIX"));
    expect(admin.tables.resume_analyses[0].is_paid_fix_unlocked).toBe(true);
    expect(admin.tables.profiles[0].interview_credits).toBe(0);
    expect(admin.tables.profiles[0].first_time_fix_used).toBe(true);
  });

  it("gives Unlimited a year", async () => {
    const admin = fakeAdmin();
    await fulfilPayment(admin, paymentOf("UNLIMITED_PLAN"), new Date("2026-11-04T00:00:00Z"));
    expect(admin.tables.profiles[0].plan_type).toBe("UNLIMITED");
    expect(admin.tables.profiles[0].plan_expiry_date).toBe("2027-11-04T00:00:00.000Z");
  });

  it("grants once when verify-payment and the webhook both run", async () => {
    const admin = fakeAdmin();
    const results = [await fulfilPayment(admin, paymentOf("AI_INTERVIEW")), await fulfilPayment(admin, paymentOf("AI_INTERVIEW"))];
    expect(results).toEqual([true, false]);
    expect(admin.tables.profiles[0].interview_credits).toBe(1);
    expect(admin.tables.profiles[0].total_payments).toBe(1);
  });

  it("releases the claim when granting fails, so a retry can still deliver", async () => {
    const admin = fakeAdmin(true);
    await expect(fulfilPayment(admin, paymentOf("AI_INTERVIEW"))).rejects.toThrow("db down");
    expect(admin.tables.payments[0].fulfilled_at).toBeNull();
  });

  it("delivers something for every product create-payment-order sells", async () => {
    // create-payment-order sells exactly the keys of _shared/prices.ts (PAYMENT_TYPES).
    const source = readFileSync(join(__dirname, "../../functions/create-payment-order/index.ts"), "utf8");
    expect(source).toContain("PAYMENT_TYPES.includes(paymentType)");
    const types = PAYMENT_TYPES;
    expect(types.length).toBeGreaterThan(5);

    for (const type of types.filter((t) => !t.startsWith("STUDIO_"))) { // Studio: studio-create-session
      const admin = fakeAdmin();
      await fulfilPayment(admin, paymentOf(type));
      const delivered =
        admin.tables.resume_analyses[0].is_paid_fix_unlocked === true ||
        admin.tables.resume_builders[0].is_paid === true ||
        admin.tables.profiles[0].plan_type === "UNLIMITED" ||
        admin.tables.profiles[0].plan_type === "PRO" ||
        (admin.tables.profiles[0].interview_credits as number) >= 1 ||
        admin.tables.service_orders.length === 1;
      expect(delivered, `${type} delivers nothing`).toBe(true);
    }
    expect(types).toEqual(expect.arrayContaining(["STUDIO_SINGLE", "STUDIO_WEEKLY", "STUDIO_YEARLY"]));
  });
});
