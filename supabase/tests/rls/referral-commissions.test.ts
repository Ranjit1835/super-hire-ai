// @vitest-environment node
// 20261130000003_referral_commissions.sql: 25% (10% on services) of a referred user's purchases for
// 12 months, held 30 days, paid out on request above ₹500 / $10, and nobody can touch anyone else's.
import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createBaseDb, createUser, asUser, asService, expectRejected, readMigration } from "../helpers/pgdb";

const SHAPE = `
  CREATE OR REPLACE FUNCTION public.is_super_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin') $$;
  CREATE TABLE public.profiles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid UNIQUE NOT NULL, referral_code text, referred_by uuid);
  CREATE TABLE public.referrals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), referrer_id uuid NOT NULL REFERENCES public.profiles(id),
    referred_user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id), credit_awarded boolean DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now());
  CREATE TABLE public.payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid, payment_type text NOT NULL,
    amount integer NOT NULL, currency text NOT NULL DEFAULT 'INR', status text NOT NULL DEFAULT 'SUCCESS');
  CREATE FUNCTION public.award_referral_credit(p uuid) RETURNS void LANGUAGE sql SECURITY DEFINER AS $$ SELECT $$;
`;

let db: PGlite;
const u = { referrer: "", friend: "", stranger: "", oldFriend: "", admin: "" };

const pay = async (user: string, type: string, amount: number, currency = "INR") =>
  (await db.query<{ id: string }>("INSERT INTO public.payments (user_id, payment_type, amount, currency) VALUES ($1,$2,$3,$4) RETURNING id",
    [user, type, amount, currency])).rows[0].id;
const record = (paymentId: string) =>
  asService(db, async (tx) => (await tx.query<{ id: string | null }>("SELECT public.record_referral_commission($1) AS id", [paymentId])).rows[0].id);
const commission = async (paymentId: string) =>
  (await db.query<{ amount: number; rate_percent: number }>("SELECT amount, rate_percent FROM public.referral_commissions WHERE payment_id = $1", [paymentId])).rows[0];

beforeAll(async () => {
  db = await createBaseDb();
  await db.exec(SHAPE);
  await db.exec(readMigration("20261130000003_referral_commissions.sql"));
  for (const k of Object.keys(u) as (keyof typeof u)[]) u[k] = await createUser(db, { superAdmin: k === "admin" });
  const prof = async (user: string) => (await db.query<{ id: string }>("INSERT INTO public.profiles (user_id) VALUES ($1) RETURNING id", [user])).rows[0].id;
  const pr = await prof(u.referrer), pf = await prof(u.friend), po = await prof(u.oldFriend);
  await prof(u.stranger);
  await db.query("INSERT INTO public.referrals (referrer_id, referred_user_id) VALUES ($1, $2)", [pr, pf]);
  await db.query("INSERT INTO public.referrals (referrer_id, referred_user_id, created_at) VALUES ($1, $2, now() - interval '13 months')", [pr, po]);
});

describe("recording commissions", () => {
  it("gives 25% of a referred user's purchase", async () => {
    const p = await pay(u.friend, "PRO_MONTH", 49900);
    expect(await record(p)).not.toBeNull();
    expect(await commission(p)).toEqual({ amount: 12475, rate_percent: 25 });
  });

  it("gives 10% on done-for-you services", async () => {
    const p = await pay(u.friend, "AUTO_APPLY_STARTER", 299900);
    await record(p);
    expect(await commission(p)).toEqual({ amount: 29990, rate_percent: 10 });
  });

  it("records each payment once", async () => {
    const p = await pay(u.friend, "RESUME_FIX", 9900);
    await record(p);
    expect(await record(p)).toBeNull();
    expect((await db.query("SELECT 1 FROM public.referral_commissions WHERE payment_id = $1", [p])).rows).toHaveLength(1);
  });

  it("gives nothing for unreferred buyers, after 12 months, or for unpaid payments", async () => {
    expect(await record(await pay(u.stranger, "PRO_MONTH", 49900))).toBeNull();
    expect(await record(await pay(u.oldFriend, "PRO_MONTH", 49900))).toBeNull();
    const failed = await pay(u.friend, "PRO_MONTH", 49900);
    await db.query("UPDATE public.payments SET status = 'FAILED' WHERE id = $1", [failed]);
    expect(await record(failed)).toBeNull();
  });

  it("can't be called by a signed-in user", async () => {
    const p = await pay(u.friend, "PRO_MONTH", 49900);
    await asUser(db, u.referrer, (tx) => expectRejected(tx, "SELECT public.record_referral_commission($1)", [p]));
  });

  it("closed the old credit hole", async () => {
    await asUser(db, u.stranger, (tx) => expectRejected(tx, "SELECT public.award_referral_credit($1)", [u.stranger]));
  });
});

describe("payouts", () => {
  const request = (user: string, cur = "INR") =>
    asUser(db, user, (tx) => tx.query<{ id: string }>("SELECT public.request_referral_payout($1, 'upi', 'priya@okaxis') AS id", [cur]), { commit: true });

  it("waits for the 30-day hold", async () => {
    await expect(request(u.referrer)).rejects.toThrow(/minimum payout not reached/);
  });

  it("pays everything available once past the hold and over ₹500", async () => {
    await record(await pay(u.friend, "AUTO_APPLY_PRO", 599900)); // 10% = 59990
    await db.query("UPDATE public.referral_commissions SET available_at = now() - interval '1 day'");
    const id = (await request(u.referrer)).rows[0].id;
    const p = (await db.query<{ amount: number }>("SELECT amount FROM public.referral_payouts WHERE id = $1", [id])).rows[0];
    expect(p.amount).toBe(12475 + 29990 + 2475 + 59990);
    await expect(request(u.referrer)).rejects.toThrow(/minimum payout not reached|already have a payout/);
  });

  it("keeps each referrer's earnings private", async () => {
    const seen = await asUser(db, u.stranger, async (tx) => ({
      c: (await tx.query("SELECT id FROM public.referral_commissions")).rows.length,
      p: (await tx.query("SELECT id FROM public.referral_payouts")).rows.length,
    }));
    expect(seen).toEqual({ c: 0, p: 0 });
  });

  it("lets only the owner decide; rejecting returns the money to the balance", async () => {
    const id = (await db.query<{ id: string }>("SELECT id FROM public.referral_payouts LIMIT 1")).rows[0].id;
    await asUser(db, u.referrer, (tx) => expectRejected(tx, "SELECT public.decide_referral_payout($1, true, 'x')", [id]));
    await asUser(db, u.admin, (tx) => tx.query("SELECT public.decide_referral_payout($1, false, 'wrong UPI')", [id]), { commit: true });
    const held = (await db.query<{ n: number }>("SELECT count(*)::int AS n FROM public.referral_commissions WHERE status = 'held' AND payout_id IS NULL")).rows[0].n;
    expect(held).toBe(4);
    const id2 = (await request(u.referrer)).rows[0].id;
    await asUser(db, u.admin, (tx) => tx.query("SELECT public.decide_referral_payout($1, true, 'UPI ref 123')", [id2]), { commit: true });
    const paid = (await db.query<{ n: number }>("SELECT count(*)::int AS n FROM public.referral_commissions WHERE status = 'paid'")).rows[0].n;
    expect(paid).toBe(4);
  });
});
