import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { isRateLimit } from "../_shared/ai.ts";
import { withoutBlanks } from "../_shared/fix-prompt.ts";
import { compareChecks } from "../_shared/fixed-text.ts";
import { questionsFor } from "../_shared/fix-questions.ts";
import { userCanFix } from "../_shared/fix-access.ts";
import type { JobMatch } from "../_shared/job-match.ts";
import { type FixedResume, makeFix } from "../_shared/make-fix.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("authorization");
    const body = await req.json();
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // The resume and its analysis come from the database, never from the request: the caller proves
    // it paid for THIS analysis (signed-in user, or the guest token of a guest checkout).
    let resumeText: string;
    let analysisResult: Record<string, unknown>;
    let guestId: string | null = null;
    let analysisId: string | null = null;
    let matchOwner: [string, string];
    let preview: FixedResume | null = null;

    if (typeof body.guestToken === "string" && UUID.test(body.guestToken)) {
      const { data: guest } = await admin
        .from("guest_analyses")
        .select("id, resume_text, analysis_result, fix_paid_at, fixed_content, fix_preview")
        .eq("session_token", body.guestToken)
        .maybeSingle();
      if (!guest) return json({ error: "Analysis not found" }, 404);
      if (!guest.fix_paid_at) return json({ error: "Payment required" }, 402);
      // Generated once and kept, so reopening the link doesn't pay for the AI again.
      // Fixes made before 2026-12-24 can hold blanks like [X%].
      if (guest.fixed_content) {
        const kept = withoutBlanks(guest.fixed_content, guest.resume_text ?? "");
        return json({ fixedContent: kept, checks: compareChecks(guest.resume_text ?? "", kept), questions: questionsFor(kept) });
      }
      resumeText = guest.resume_text ?? "";
      analysisResult = guest.analysis_result ?? {};
      guestId = guest.id;
      preview = guest.fix_preview;
      matchOwner = ["guest_analysis_id", guest.id];
    } else {
      if (!authHeader) return json({ error: "Unauthorized" }, 401);
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) return json({ error: "Unauthorized" }, 401);

      const id = body.resumeAnalysisId;
      if (typeof id !== "string" || !UUID.test(id)) return json({ error: "resumeAnalysisId required" }, 400);
      const [{ data: analysis }, { data: profile }] = await Promise.all([
        admin.from("resume_analyses").select("resume_text, analysis_result, is_paid_fix_unlocked, fixed_content").eq("id", id).eq("user_id", user.id).maybeSingle(),
        admin.from("profiles").select("plan_type, plan_expiry_date, early_bird_active, early_bird_expiry_date").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!analysis) return json({ error: "Analysis not found" }, 404);
      if (!userCanFix(profile, analysis)) return json({ error: "Payment required" }, 402);
      resumeText = analysis.resume_text ?? "";
      analysisResult = analysis.analysis_result ?? {};
      analysisId = id;
      // Kept from last time, and still right unless they have compared the resume with another job since.
      preview = analysis.fixed_content;
      matchOwner = ["resume_analysis_id", id];
    }

    if (resumeText.length < 50) throw new Error("Resume text too short");
    if (resumeText.length > 50000) throw new Error("Resume text exceeds maximum size");

    // If they compared the resume with a job post, the fix is aimed at the one compared last.
    const { data: jobMatch } = await admin.from("job_matches").select("result")
      .eq(matchOwner[0], matchOwner[1]).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const match = (jobMatch?.result ?? null) as JobMatch | null;

    let fixedContent: FixedResume;
    // A guest's report already showed the start of this fix, so they get that one, unless they have since
    // compared the resume with a job. A signed-in buyer gets the fix they had.
    if (preview && (preview.targetJob ?? "") === (match?.jobTitle ?? "")) {
      fixedContent = preview;
    } else {
      try {
        fixedContent = await makeFix(resumeText, analysisResult, match);
      } catch (e) {
        if (isRateLimit(e)) return json({ error: "Rate limit exceeded" }, 429);
        console.error("fix-resume AI call failed:", e);
        throw new Error("AI fix generation failed");
      }
    }

    if (guestId) {
      await admin.from("guest_analyses").update({ fixed_content: fixedContent }).eq("id", guestId);
    } else if (analysisId && fixedContent !== preview) {
      await admin.from("resume_analyses").update({ fixed_content: fixedContent }).eq("id", analysisId);
    }

    return json({ fixedContent, checks: compareChecks(resumeText, fixedContent), questions: questionsFor(fixedContent) });
  } catch (e) {
    console.error("fix-resume error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
