// @vitest-environment node
// 20261130000001_guest_fix_checkout.sql: a Resume Fix can be paid for without an account, and a guest
// still can't read payments or guest analyses directly (edge functions use the service role).
import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createBaseDb, createUser, asUser, asService, readMigration } from "../helpers/pgdb";

const SHAPE = `
  CREATE TABLE public.resume_analyses (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL);
  CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    resume_analysis_id UUID REFERENCES public.resume_analyses(id),
    payment_type TEXT NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL DEFAULT 'INR',
    razorpay_order_id TEXT UNIQUE, status TEXT NOT NULL DEFAULT 'INITIATED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Users can view own payments" ON public.payments FOR SELECT USING (auth.uid() = user_id);
  GRANT SELECT ON public.payments TO anon, authenticated;
  CREATE TABLE public.guest_analyses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), session_token text NOT NULL UNIQUE,
    analysis_result jsonb NOT NULL DEFAULT '{}', resume_text text, file_name text NOT NULL DEFAULT 'r.pdf',
    content_hash text NOT NULL DEFAULT 'h', created_at timestamptz DEFAULT now(),
    expires_at timestamptz DEFAULT (now() + interval '7 days'), claimed_by uuid
  );
  ALTER TABLE public.guest_analyses ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Deny all direct access" ON public.guest_analyses FOR ALL USING (false);
  GRANT SELECT ON public.guest_analyses TO anon, authenticated;
`;

let db: PGlite;
let guestId = "";
let user = "";

beforeAll(async () => {
  db = await createBaseDb();
  await db.exec(SHAPE);
  await db.exec(readMigration("20261130000001_guest_fix_checkout.sql"));
  user = await createUser(db);
  guestId = (await db.query<{ id: string }>(
    "INSERT INTO public.guest_analyses (session_token) VALUES ('tok') RETURNING id")).rows[0].id;
});

describe("guest fix checkout schema", () => {
  it("records a guest payment with no user", async () => {
    await asService(db, (tx) => tx.query(
      `INSERT INTO public.payments (user_id, guest_analysis_id, guest_email, payment_type, amount, razorpay_order_id)
       VALUES (NULL, $1, 'a@b.co', 'RESUME_FIX', 899, 'order_g')`, [guestId]));
    const r = await db.query<{ n: number }>("SELECT count(*)::int AS n FROM public.payments WHERE guest_analysis_id = $1", [guestId]);
    expect(r.rows[0].n).toBe(1);
  });

  it("refuses a payment that belongs to nobody", async () => {
    await expect(db.query(
      "INSERT INTO public.payments (user_id, payment_type, amount) VALUES (NULL, 'RESUME_FIX', 899)")).rejects.toThrow(/payments_owner_check/);
  });

  it("still accepts ordinary user payments", async () => {
    await db.query("INSERT INTO public.payments (user_id, payment_type, amount) VALUES ($1, 'RESUME_FIX', 899)", [user]);
  });

  it("stores what the guest bought and the generated fix", async () => {
    await db.query(
      "UPDATE public.guest_analyses SET fix_paid_at = now(), guest_email = 'a@b.co', fixed_content = '{\"name\":\"A\"}' WHERE id = $1", [guestId]);
    const r = await db.query<{ name: string }>("SELECT fixed_content->>'name' AS name FROM public.guest_analyses WHERE id = $1", [guestId]);
    expect(r.rows[0].name).toBe("A");
  });

  it("gives an anonymous visitor no direct read of guest payments or analyses", async () => {
    const rows = await asUser(db, null, async (tx) => ({
      payments: (await tx.query("SELECT id FROM public.payments")).rows.length,
      guests: (await tx.query("SELECT id FROM public.guest_analyses")).rows.length,
    }));
    expect(rows).toEqual({ payments: 0, guests: 0 });
  });

  it("is safe to apply twice", async () => {
    await db.exec(readMigration("20261130000001_guest_fix_checkout.sql"));
  });
});
