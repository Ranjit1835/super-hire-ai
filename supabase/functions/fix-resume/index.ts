import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { aiToolCall, isRateLimit } from "../_shared/ai.ts";
import { NO_INVENTED_METRICS_RULE } from "../_shared/resume-honesty.ts";
import { userCanFix } from "../_shared/fix-access.ts";
import { targetJobPrompt, type JobMatch } from "../_shared/job-match.ts";
import { normalizeForMatch } from "../_shared/resume-checks.ts";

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
    let matchOwner: [string, string];

    if (typeof body.guestToken === "string" && UUID.test(body.guestToken)) {
      const { data: guest } = await admin
        .from("guest_analyses")
        .select("id, resume_text, analysis_result, fix_paid_at, fixed_content")
        .eq("session_token", body.guestToken)
        .maybeSingle();
      if (!guest) return json({ error: "Analysis not found" }, 404);
      if (!guest.fix_paid_at) return json({ error: "Payment required" }, 402);
      // Generated once and kept, so reopening the link doesn't pay for the AI again.
      if (guest.fixed_content) return json({ fixedContent: guest.fixed_content });
      resumeText = guest.resume_text ?? "";
      analysisResult = guest.analysis_result ?? {};
      guestId = guest.id;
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
        admin.from("resume_analyses").select("resume_text, analysis_result, is_paid_fix_unlocked").eq("id", id).eq("user_id", user.id).maybeSingle(),
        admin.from("profiles").select("plan_type, plan_expiry_date, early_bird_active, early_bird_expiry_date").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!analysis) return json({ error: "Analysis not found" }, 404);
      if (!userCanFix(profile, analysis)) return json({ error: "Payment required" }, 402);
      resumeText = analysis.resume_text ?? "";
      analysisResult = analysis.analysis_result ?? {};
      matchOwner = ["resume_analysis_id", id];
    }

    if (resumeText.length < 50) throw new Error("Resume text too short");
    if (resumeText.length > 50000) throw new Error("Resume text exceeds maximum size");

    // If they compared the resume with a job post, the fix is aimed at the one compared last.
    const { data: jobMatch } = await admin.from("job_matches").select("result")
      .eq(matchOwner[0], matchOwner[1]).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const match = (jobMatch?.result ?? null) as JobMatch | null;

    const systemPrompt = `You are an elite professional resume writer and ATS optimization specialist. Given a resume and its detailed analysis, generate a measurably improved version.

IMPROVEMENT REQUIREMENTS:
1. QUANTIFICATION: Make impact measurable. Keep every real number from the resume and bring it to the front of the bullet. Where a bullet has no number, add a [placeholder] naming what the candidate should measure — never a made-up figure.
2. ACTION VERBS: Replace weak verbs (helped, worked, responsible for, managed) with high-impact verbs (spearheaded, architected, accelerated, delivered, orchestrated, engineered).
3. KEYWORD ENRICHMENT: Naturally weave in the missing high-impact keywords identified in the analysis. Ensure domain-critical terms appear in context.
4. SECTION CLARITY: Ensure each section is clearly delineated, properly ordered, and ATS-parseable.
5. SUMMARY: Rewrite to be a compelling 3-4 sentence value proposition that immediately communicates seniority, specialization, and measurable impact.

RULES:
- Do NOT fabricate experience, companies, or qualifications
- Lose nothing: every job, project, certification, degree and profile link in the resume must appear in the result
- experience holds jobs and internships only. Personal, academic and portfolio projects go in projects
- links: copy LinkedIn, GitHub and portfolio URLs exactly as written in the resume. If the resume shows no URL, leave links empty
- Improve existing content — don't invent new roles or achievements
- Every bullet should follow: Strong Verb + What You Did + Result — using the candidate's real result, or a [placeholder] when the resume doesn't state one
- The improved version must logically produce better scores when re-analyzed
- Keep professional tone — no buzzwords without substance
${NO_INVENTED_METRICS_RULE}`;

    let fixedContent: any;
    try {
      fixedContent = await aiToolCall({
        system: systemPrompt,
        messages: [{
          role: "user",
          content: `Original Resume:\n${resumeText}\n\nAnalysis Feedback:\n${JSON.stringify(analysisResult, null, 2)}\n\nGenerate an improved version.${targetJobPrompt(match)}`,
        }],
        toolName: "submit_fixed_resume",
        toolDescription: "Submit the improved resume content",
        temperature: 0.3,
        parameters: {
          type: "object",
          properties: {
            name: { type: "string" },
            email: { type: "string" },
            phone: { type: "string" },
            summary: { type: "string" },
            experience: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  company: { type: "string" },
                  duration: { type: "string" },
                  bullets: { type: "array", items: { type: "string" } },
                },
                required: ["title", "company", "duration", "bullets"],
              },
            },
            education: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  degree: { type: "string" },
                  school: { type: "string" },
                  year: { type: "string" },
                },
                required: ["degree", "school", "year"],
              },
            },
            skills: { type: "array", items: { type: "string" } },
            links: { type: "array", items: { type: "string" }, description: "Profile URLs written in the resume" },
            projects: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  tech: { type: "string", description: "Tools used, comma separated, or empty" },
                  bullets: { type: "array", items: { type: "string" } },
                },
                required: ["name", "tech", "bullets"],
              },
            },
            certifications: { type: "array", items: { type: "string" }, description: "Name, issuer and year as in the resume" },
          },
          required: ["name", "email", "summary", "experience", "education", "skills", "links", "projects", "certifications"],
        },
      });
    } catch (e) {
      if (isRateLimit(e)) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("fix-resume AI call failed:", e);
      throw new Error("AI fix generation failed");
    }

    // A profile URL is only kept if the resume really has it.
    const resumeNorm = normalizeForMatch(resumeText).replace(/\s+/g, "");
    fixedContent.links = (Array.isArray(fixedContent.links) ? fixedContent.links : [])
      .filter((l: unknown): l is string => typeof l === "string" && l.includes("."))
      .filter((l: string) => resumeNorm.includes(normalizeForMatch(l).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")));
    if (match?.jobTitle) fixedContent.targetJob = match.jobTitle;

    if (guestId) {
      await admin.from("guest_analyses").update({ fixed_content: fixedContent }).eq("id", guestId);
    }

    return json({ fixedContent });
  } catch (e) {
    console.error("fix-resume error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
