// @vitest-environment node
// 20261223000001: only the server writes analyses; users still read and delete their own.
import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createBaseDb, createUser, asUser, asService, expectRejected, affected, readMigration } from "../helpers/pgdb";

const SHAPE = `
  CREATE TABLE public.resume_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL, is_paid_fix_unlocked BOOLEAN DEFAULT false
  );
  ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Users can view own analyses" ON public.resume_analyses FOR SELECT USING (auth.uid() = user_id);
  CREATE POLICY "Users can insert own analyses" ON public.resume_analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
  CREATE POLICY "Users can delete own analyses" ON public.resume_analyses FOR DELETE USING (auth.uid() = user_id);
`;
const ROW = "INSERT INTO public.resume_analyses (user_id) VALUES ($1)";

let db: PGlite;
let user = "";

beforeAll(async () => {
  db = await createBaseDb();
  await db.exec(SHAPE);
  user = await createUser(db);
  await db.exec(readMigration("20261223000001_resume_analyses_server_writes.sql"));
  await db.query("INSERT INTO public.resume_analyses (user_id) VALUES ($1)", [user]);
});

describe("resume_analyses writes", () => {
  it("the browser can't insert or update", async () => {
    await asUser(db, user, async (tx) => {
      expect(await expectRejected(tx, ROW, [user])).toMatch(/permission denied/);
      expect(await expectRejected(tx, "UPDATE public.resume_analyses SET is_paid_fix_unlocked = false WHERE user_id = $1", [user])).toMatch(/permission denied/);
    });
  });

  it("edge functions can still write", async () => {
    await asService(db, async (tx) => expect(await affected(tx, ROW, [user])).toBe(1));
  });

  it("a user can still read and delete their own", async () => {
    await asUser(db, user, async (tx) => {
      expect((await tx.query("SELECT 1 FROM public.resume_analyses")).rows.length).toBeGreaterThan(0);
      expect(await affected(tx, "DELETE FROM public.resume_analyses WHERE user_id = $1", [user])).toBeGreaterThan(0);
    });
  });
});
