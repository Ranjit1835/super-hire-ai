import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { detectResumeType, PROMPT_VERSION, runAiAnalysis } from "../_shared/analysis.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("authorization");
    const body = await req.json();
    const resumeText = body.resumeText;
    const fileName = body.fileName;
    const contentHash = body.contentHash;
    const previousAnalysisId = body.previousAnalysisId;
    const guestMode = body.guestMode === true;

    // ─── Input Validation ────────────────────────────────────────────
    if (!resumeText || typeof resumeText !== "string") throw new Error("Invalid resume text");
    if (resumeText.length < 50) throw new Error("Resume text too short");
    if (resumeText.length > 50000) throw new Error("Resume text exceeds maximum size");
    if (!fileName || typeof fileName !== "string") throw new Error("Invalid file name");
    if (fileName.length > 255) throw new Error("File name too long");
    if (!/^[\w\s.\-()]+\.(pdf|docx)$/i.test(fileName)) throw new Error("Invalid file name format");
    if (!contentHash || typeof contentHash !== "string") throw new Error("Invalid content hash");
    if (!/^[a-f0-9]{64}$/.test(contentHash)) throw new Error("Invalid content hash format");

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // ─── GUEST MODE ──────────────────────────────────────────────────
    if (guestMode || !authHeader) {
      console.log("[GUEST] Starting guest analysis for:", fileName);

      // Rate limit: max 5 guest analyses per content hash to prevent abuse
      const { count } = await serviceClient
        .from("guest_analyses")
        .select("*", { count: "exact", head: true })
        .eq("content_hash", contentHash)
        .gte("created_at", new Date(Date.now() - 3600000).toISOString());

      if ((count ?? 0) >= 5) {
        return new Response(JSON.stringify({ error: "Too many analyses. Please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check global cache first
      const { data: globalCached } = await serviceClient
        .from("resume_score_cache")
        .select("*")
        .eq("content_hash", contentHash)
        .maybeSingle();

      let analysisResult;
      const resumeType = detectResumeType(resumeText);

      if (globalCached && globalCached.analysis_result?.promptVersion === PROMPT_VERSION) {
        analysisResult = globalCached.analysis_result;
      } else {
        analysisResult = await runAiAnalysis(resumeText, resumeType, null, null);

        // Store in global cache
        await serviceClient.from("resume_score_cache").upsert({
          content_hash: contentHash,
          ats_score: analysisResult.atsScore,
          recruiter_scan_score: analysisResult.recruiterScanScore,
          keyword_strength_score: analysisResult.keywordStrengthScore,
          quantification_score: analysisResult.quantificationScore,
          structure_score: analysisResult.structureScore,
          interview_probability: analysisResult.interviewProbability,
          market_competitiveness: analysisResult.marketCompetitivenessLevel,
          analysis_result: analysisResult,
          resume_type: analysisResult.resumeType ?? resumeType,
        });
      }

      // Generate session token and store in guest_analyses
      const sessionToken = crypto.randomUUID();
      await serviceClient.from("guest_analyses").insert({
        session_token: sessionToken,
        analysis_result: analysisResult,
        resume_text: resumeText,
        file_name: fileName,
        content_hash: contentHash,
        ats_score: analysisResult.atsScore,
        structure_score: analysisResult.structureScore,
        keyword_strength_score: analysisResult.keywordStrengthScore,
        quantification_score: analysisResult.quantificationScore,
        recruiter_scan_score: analysisResult.recruiterScanScore,
        interview_probability: analysisResult.interviewProbability,
        market_competitiveness: analysisResult.marketCompetitivenessLevel,
        resume_type: analysisResult.resumeType ?? resumeType,
      });

      console.log("[GUEST] Analysis stored with token:", sessionToken);

      return new Response(JSON.stringify({ guestToken: sessionToken, atsScore: analysisResult.atsScore, resumeType: analysisResult.resumeType ?? resumeType }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── AUTHENTICATED MODE (existing logic) ─────────────────────────
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    if (previousAnalysisId !== undefined && previousAnalysisId !== null) {
      if (typeof previousAnalysisId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(previousAnalysisId)) {
        throw new Error("Invalid previous analysis ID format");
      }
    }

    // Step 1: Check user-specific cache
    const { data: cached } = await supabase
      .from("resume_analyses")
      .select("id")
      .eq("user_id", user.id)
      .eq("content_hash", contentHash)
      .maybeSingle();

    if (cached) {
      return new Response(JSON.stringify({ id: cached.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 2: Check global score cache
    const { data: globalCached } = await serviceClient
      .from("resume_score_cache")
      .select("*")
      .eq("content_hash", contentHash)
      .maybeSingle();

    if (globalCached && globalCached.analysis_result?.promptVersion === PROMPT_VERSION) {
      const { data: inserted, error: insertError } = await supabase
        .from("resume_analyses")
        .insert({
          user_id: user.id,
          file_name: fileName,
          content_hash: contentHash,
          resume_text: resumeText,
          ats_score: globalCached.ats_score,
          recruiter_scan_score: globalCached.recruiter_scan_score,
          keyword_strength_score: globalCached.keyword_strength_score,
          quantification_score: globalCached.quantification_score,
          structure_score: globalCached.structure_score,
          interview_probability: globalCached.interview_probability,
          market_competitiveness: globalCached.market_competitiveness,
          analysis_result: globalCached.analysis_result,
          resume_type: globalCached.analysis_result?.resumeType ?? globalCached.resume_type,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;
      return new Response(JSON.stringify({ id: inserted.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 3: Run AI analysis
    let previousScores: Record<string, number> | null = null;
    let previousResumeText: string | null = null;
    if (previousAnalysisId) {
      const { data: prev } = await supabase
        .from("resume_analyses")
        .select("ats_score, recruiter_scan_score, keyword_strength_score, quantification_score, structure_score, interview_probability, resume_text")
        .eq("id", previousAnalysisId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (prev) {
        previousScores = {
          atsScore: prev.ats_score ?? 0,
          recruiterScanScore: prev.recruiter_scan_score ?? 0,
          keywordStrengthScore: prev.keyword_strength_score ?? 0,
          quantificationScore: prev.quantification_score ?? 0,
          structureScore: prev.structure_score ?? 0,
          interviewProbability: prev.interview_probability ?? 0,
        };
        previousResumeText = prev.resume_text;
      }
    }

    const resumeType = detectResumeType(resumeText);
    console.log("Detected resume type:", resumeType);

    const analysisResult = await runAiAnalysis(resumeText, resumeType, previousScores, previousResumeText);

    // Step 4: Store in global cache
    await serviceClient.from("resume_score_cache").upsert({
      content_hash: contentHash,
      ats_score: analysisResult.atsScore,
      recruiter_scan_score: analysisResult.recruiterScanScore,
      keyword_strength_score: analysisResult.keywordStrengthScore,
      quantification_score: analysisResult.quantificationScore,
      structure_score: analysisResult.structureScore,
      interview_probability: analysisResult.interviewProbability,
      market_competitiveness: analysisResult.marketCompetitivenessLevel,
      analysis_result: analysisResult,
      resume_type: analysisResult.resumeType ?? resumeType,
    });

    // Step 5: Store user-specific record
    const { data: inserted, error: insertError } = await supabase
      .from("resume_analyses")
      .insert({
        user_id: user.id,
        file_name: fileName,
        content_hash: contentHash,
        resume_text: resumeText,
        ats_score: analysisResult.atsScore,
        recruiter_scan_score: analysisResult.recruiterScanScore,
        keyword_strength_score: analysisResult.keywordStrengthScore,
        quantification_score: analysisResult.quantificationScore,
        structure_score: analysisResult.structureScore,
        interview_probability: analysisResult.interviewProbability,
        market_competitiveness: analysisResult.marketCompetitivenessLevel,
        analysis_result: analysisResult,
        resume_type: analysisResult.resumeType ?? resumeType,
      })
      .select("id")
      .single();

    if (insertError) throw insertError;

    return new Response(JSON.stringify({ id: inserted.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-resume error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
