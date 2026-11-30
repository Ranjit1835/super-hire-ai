// @vitest-environment node
// 20261130000002_b2c_pricing_v2_and_services.sql: new payment types, and done-for-you orders that a
// buyer can only fill in the intake of, and only the owner (super admin) can move along.
import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createBaseDb, createUser, asUser, asService, expectRejected, readMigration } from "../helpers/pgdb";

const SHAPE = `
  CREATE OR REPLACE FUNCTION public.is_super_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin') $$;
  CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID, payment_type TEXT NOT NULL,
    amount INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'INITIATED'
  );
`;

let db: PGlite;
let buyer = "", other = "", admin = "", order = "";

beforeAll(async () => {
  db = await createBaseDb();
  await db.exec(SHAPE);
  await db.exec(readMigration("20261130000002_b2c_pricing_v2_and_services.sql"));
  buyer = await createUser(db);
  other = await createUser(db);
  admin = await createUser(db, { superAdmin: true });
  const pay = (await db.query<{ id: string }>(
    "INSERT INTO public.payments (user_id, payment_type) VALUES ($1, 'AUTO_APPLY_STARTER') RETURNING id", [buyer])).rows[0].id;
  order = await asService(db, async (tx) => (await tx.query<{ id: string }>(
    "INSERT INTO public.service_orders (user_id, payment_id, service_type) VALUES ($1, $2, 'AUTO_APPLY_STARTER') RETURNING id",
    [buyer, pay])).rows[0].id);
});

describe("pricing v2 payment types", () => {
  it("accepts the new products and still refuses unknown ones", async () => {
    for (const t of ["PRO_MONTH", "PRO_STUDENT_MONTH", "INTERVIEW_PACK_5", "PROFILE_OPTIMIZATION", "AUTO_APPLY_PRO"]) {
      await db.query("INSERT INTO public.payments (user_id, payment_type) VALUES ($1, $2)", [buyer, t]);
    }
    await expect(db.query("INSERT INTO public.payments (user_id, payment_type) VALUES ($1, 'FREE_MONEY')", [buyer])).rejects.toThrow();
  });
});

describe("service orders", () => {
  it("lets the buyer read only their own orders", async () => {
    expect(await asUser(db, buyer, async (tx) => (await tx.query("SELECT id FROM public.service_orders")).rows.length)).toBe(1);
    expect(await asUser(db, other, async (tx) => (await tx.query("SELECT id FROM public.service_orders")).rows.length)).toBe(0);
  });

  it("moves the order into the queue when the buyer submits the intake", async () => {
    await asUser(db, buyer, (tx) => tx.query(
      `UPDATE public.service_orders SET intake = '{"roles":"Backend Engineer"}' WHERE id = $1`, [order]), { commit: true });
    const r = await db.query<{ status: string; at: string | null }>(
      "SELECT status, intake_submitted_at AS at FROM public.service_orders WHERE id = $1", [order]);
    expect(r.rows[0].status).toBe("in_progress");
    expect(r.rows[0].at).not.toBeNull();
  });

  it("never lets a buyer change the status or create an order", async () => {
    await asUser(db, buyer, async (tx) => {
      await expectRejected(tx, "UPDATE public.service_orders SET status = 'delivered' WHERE id = $1", [order]);
      await expectRejected(tx, "INSERT INTO public.service_orders (user_id, service_type) VALUES ($1, 'PROFILE_OPTIMIZATION')", [buyer]);
    });
  });

  it("lets only the owner move an order along", async () => {
    await asUser(db, buyer, (tx) => expectRejected(tx, "SELECT public.b2c_update_service_order($1, 'delivered', 'x')", [order]));
    await asUser(db, admin, (tx) => tx.query("SELECT public.b2c_update_service_order($1, 'delivered', 'Sent 58 applications')", [order]), { commit: true });
    const r = await db.query<{ status: string }>("SELECT status FROM public.service_orders WHERE id = $1", [order]);
    expect(r.rows[0].status).toBe("delivered");
  });

  it("locks the intake once the order is delivered", async () => {
    const n = await asUser(db, buyer, async (tx) =>
      (await tx.query("UPDATE public.service_orders SET intake = '{}' WHERE id = $1 RETURNING id", [order])).rows.length);
    expect(n).toBe(0);
  });
});
