import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { aiToolCall, isRateLimit } from "../_shared/ai.ts";
import { userCanFix } from "../_shared/fix-access.ts";
import { ANSWER_PROMPT, applyAnswers, cleanContent, linkFrom, MAX_QUESTIONS, phoneFrom, questionsFor } from "../_shared/fix-questions.ts";
import { compareChecks } from "../_shared/fixed-text.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ROUNDS = 10;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const raw = await req.text();
    if (raw.length > 100_000) return json({ error: "That's too long." }, 400);
    const body = JSON.parse(raw);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Same proof of payment as fix-resume.
    let table: "guest_analyses" | "resume_analyses";
    // deno-lint-ignore no-explicit-any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let row: any;
    if (typeof body.guestToken === "string" && UUID.test(body.guestToken)) {
      table = "guest_analyses";
      ({ data: row } = await admin.from(table).select("id, resume_text, fix_paid_at, fixed_content").eq("session_token", body.guestToken).is("claimed_by", null).maybeSingle());
      if (!row) return json({ error: "Report not found" }, 404);
      if (!row.fix_paid_at) return json({ error: "Payment required" }, 402);
    } else {
      table = "resume_analyses";
      const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
      const { data: { user } } = bearer ? await admin.auth.getUser(bearer) : { data: { user: null } };
      if (!user) return json({ error: "Please sign in again." }, 401);
      const id = body.resumeAnalysisId;
      if (typeof id !== "string" || !UUID.test(id)) return json({ error: "Report not found" }, 400);
      const [{ data }, { data: profile }] = await Promise.all([
        admin.from(table).select("id, resume_text, is_paid_fix_unlocked, fixed_content").eq("id", id).eq("user_id", user.id).maybeSingle(),
        admin.from("profiles").select("plan_type, plan_expiry_date, early_bird_active, early_bird_expiry_date").eq("user_id", user.id).maybeSingle(),
      ]);
      row = data;
      if (!row) return json({ error: "Report not found" }, 404);
      if (!userCanFix(profile, row)) return json({ error: "Payment required" }, 402);
    }
    const stored = row.fixed_content;
    if (!stored) return json({ error: "Open your fixed resume first, then add your answers." }, 409);
    const rounds = Number(stored.rounds) || 0;
    if (rounds >= ROUNDS) return json({ error: "You've added answers 10 times. Use Edit for more changes." }, 429);

    let content = cleanContent(body.content);
    if (!content.name && !content.summary) return json({ error: "Reload the page and try again." }, 400);
    const problems: string[] = [];
    if (body.phone) {
      const phone = phoneFrom(body.phone);
      if (phone) content.phone = phone; else problems.push("phone");
    }
    if (body.link) {
      const link = linkFrom(body.link);
      if (link) content.links = [...new Set([...content.links, link])]; else problems.push("link");
    }

    // Only bullets that are in the resume, with an answer.
    const asked = questionsFor({ ...content, questions: stored.questions });
    const items = (Array.isArray(body.answers) ? body.answers : [])
      .map((a: { bullet?: unknown; answer?: unknown }) => ({ q: asked.find((q) => q.bullet === a?.bullet), answer: typeof a?.answer === "string" ? a.answer.replace(/\s+/g, " ").trim().slice(0, 120) : "" }))
      .filter((a: { q?: unknown; answer: string }) => a.q && a.answer)
      .slice(0, MAX_QUESTIONS)
      .map((a: { q: { bullet: string; ask: string }; answer: string }) => ({ ...a.q, answer: a.answer }));
    let unused: string[] = [];
    if (items.length) {
      const out = await aiToolCall({
        system: ANSWER_PROMPT,
        messages: [{ role: "user", content: items.map((it: { bullet: string; ask: string; answer: string }, n: number) => `${n + 1}. Line: ${JSON.stringify(it.bullet)}\n   Question: ${JSON.stringify(it.ask)}\n   Answer: ${JSON.stringify(it.answer)}`).join("\n") }],
        toolName: "submit_lines",
        toolDescription: "Submit the rewritten lines",
        temperature: 0.1,
        reasoningEffort: "low",
        parameters: { type: "object", properties: { lines: { type: "array", items: { type: "string" }, description: "One line per item, same order" } }, required: ["lines"] },
      });
      ({ content, unused } = applyAnswers(content, items, out.lines));
    }

    const saved = { ...content, questions: stored.questions, rounds: rounds + 1, ...(stored.targetJob ? { targetJob: stored.targetJob } : {}) };
    const { error } = await admin.from(table).update({ fixed_content: saved }).eq("id", row.id);
    if (error) throw error;
    return json({ fixedContent: saved, checks: compareChecks(row.resume_text ?? "", saved), questions: questionsFor(saved), unused, problems });
  } catch (e) {
    if (isRateLimit(e)) return json({ error: "Our AI is busy right now. Please try again in a minute." }, 429);
    console.error("fix-answers error:", e);
    return json({ error: "We couldn't add your answers. Please try again." }, 500);
  }
});
