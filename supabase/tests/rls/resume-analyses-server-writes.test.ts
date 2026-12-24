// @vitest-environment node
// Edge functions save a signed-in user's analysis with that user's own permissions, so the insert must
// work, but the paid-unlock columns and every update stay server-only.
import { describe, it, expect, beforeAll } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createBaseDb, createUser, asUser, asService, expectRejected, affected, readMigration } from "../helpers/pgdb";

const SHAPE = `
  CREATE TABLE public.guest_analyses (id UUID PRIMARY KEY DEFAULT gen_random_uuid());
  CREATE TABLE public.resume_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID NOT NULL, file_name TEXT, content_hash TEXT, resume_text TEXT,
    ats_score INT, recruiter_scan_score INT, keyword_strength_score INT, quantification_score INT, structure_score INT,
    interview_probability INT, market_competitiveness TEXT, analysis_result JSONB, resume_type TEXT,
    is_paid_fix_unlocked BOOLEAN DEFAULT false, paid_fix_unlocked_at TIMESTAMPTZ
  );
  ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "Users can view own analyses" ON public.resume_analyses FOR SELECT USING (auth.uid() = user_id);
  CREATE POLICY "Users can insert own analyses" ON public.resume_analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
  CREATE POLICY "Users can delete own analyses" ON public.resume_analyses FOR DELETE USING (auth.uid() = user_id);
`;
// The columns analyze-resume and claim-guest-analysis write.
const SAVE = `INSERT INTO public.resume_analyses (user_id, file_name, content_hash, resume_text, ats_score, recruiter_scan_score,
  keyword_strength_score, quantification_score, structure_score, interview_probability, market_competitiveness, analysis_result, resume_type)
  VALUES ($1, 'cv.pdf', 'h', 't', 1, 1, 1, 1, 1, 1, 'Strong', '{}', 'STUDENT') RETURNING id`;

let db: PGlite;
let user = "";
let other = "";

beforeAll(async () => {
  db = await createBaseDb();
  await db.exec(SHAPE);
  user = await createUser(db);
  other = await createUser(db);
  await db.exec(readMigration("20261223132047_resume_analyses_server_writes.sql"));
  await db.exec(readMigration("20261223183321_resume_analyses_restore_signed_in_save.sql"));
  await db.exec(readMigration("20261223191917_job_matches.sql"));
  await db.exec(readMigration("20261224032659_cover_letters.sql"));
  await db.exec(readMigration("20261224100113_fix_preview.sql"));
  await db.exec(readMigration("20261224103316_resume_analyses_fixed_content.sql"));
  await db.query("INSERT INTO public.resume_analyses (user_id) VALUES ($1)", [user]);
});

describe("resume_analyses writes", () => {
  it("a signed-in check can be saved, only for that user", async () => {
    await asUser(db, user, async (tx) => {
      expect((await tx.query(SAVE, [user])).rows).toHaveLength(1);
      expect(await expectRejected(tx, SAVE, [other])).toMatch(/row-level security/);
    });
  });

  it("a user can't unlock the paid fix", async () => {
    await asUser(db, user, async (tx) => {
      expect(await expectRejected(tx, "INSERT INTO public.resume_analyses (user_id, is_paid_fix_unlocked) VALUES ($1, true)", [user])).toMatch(/permission denied/);
      expect(await expectRejected(tx, "UPDATE public.resume_analyses SET is_paid_fix_unlocked = true WHERE user_id = $1", [user])).toMatch(/permission denied/);
      expect(await expectRejected(tx, "INSERT INTO public.resume_analyses (user_id, fixed_content) VALUES ($1, '{}')", [user])).toMatch(/permission denied/);
    });
  });

  it("the server can still write, and the user can read and delete their own", async () => {
    await asService(db, async (tx) => expect(await affected(tx, "UPDATE public.resume_analyses SET is_paid_fix_unlocked = true WHERE user_id = $1", [user])).toBeGreaterThan(0));
    await asUser(db, user, async (tx) => {
      expect((await tx.query("SELECT 1 FROM public.resume_analyses")).rows.length).toBeGreaterThan(0);
      expect(await affected(tx, "DELETE FROM public.resume_analyses WHERE user_id = $1", [user])).toBeGreaterThan(0);
    });
  });
});

describe.each(["job_matches", "cover_letters", "funnel_daily"])("%s", (table) => {
  it("is closed to the browser", async () => {
    await asUser(db, user, async (tx) => expect(await expectRejected(tx, `SELECT * FROM public.${table}`)).toMatch(/permission denied/));
  });
});

describe("count_funnel_step", () => {
  const ADD = "SELECT public.count_funnel_step('price_clicked')";
  it("adds up per day, for the server only", async () => {
    await asService(db, async (tx) => {
      await tx.query(ADD);
      await tx.query(ADD);
      expect((await tx.query("SELECT n FROM public.funnel_daily WHERE step = 'price_clicked'")).rows).toEqual([{ n: 2 }]);
    });
    await asUser(db, user, async (tx) => expect(await expectRejected(tx, ADD)).toMatch(/permission denied/));
  });
});
