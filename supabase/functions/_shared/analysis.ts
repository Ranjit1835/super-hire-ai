// The free report: prompt, schema, scoring and the checks on what the model returns.
// analyze-resume handles the request, cache and storage; everything about the report itself is here.
import { aiToolCall, AiError } from "./ai.ts";
import { FINISHED_TEXT_RULE, keepRealNumbers, REWRITE_PROMPT, staysWithResume, withoutBlanks } from "./fix-prompt.ts";
import { filterMissingKeywords, quoteInResume, runAtsChecks } from "./resume-checks.ts";

// ─── Deterministic Metrics Engine ───────────────────────────────────────────
const STRONG_VERBS = new Set([
  "spearheaded","architected","accelerated","delivered","orchestrated","engineered",
  "transformed","optimized","pioneered","launched","negotiated","streamlined",
  "redesigned","automated","consolidated","drove","increased","reduced","generated",
  "implemented","developed","established","led","built","scaled","improved","achieved",
  "exceeded","managed","directed","created","designed","executed","resolved","overhauled",
]);
const WEAK_VERBS = new Set([
  "helped","worked","responsible","assisted","participated","contributed","involved",
  "supported","handled","used","utilized","did","made","got","tried",
]);

function computeTextMetrics(text: string) {
  if (!text) return { quantCount: 0, strongVerbCount: 0, weakVerbCount: 0, keywordDensity: 0, sectionCount: 0 };
  const quantRegex = /\d+[.,]?\d*\s*[%$€£]|\$\s*\d+[.,]?\d*[KMBkmb]?|\d+[.,]?\d*\s*(percent|million|billion|thousand|users|customers|teams|people|projects|years|months|revenue|growth|savings|reduction|improvement|increase|decrease)/gi;
  const quantCount = (text.match(quantRegex) || []).length;
  const metricNumbers = (text.match(/\b\d+[+x%]|\$[\d,.]+[KMBkmb]?/g) || []).length;
  
  const words = text.toLowerCase().split(/\s+/);
  let strongVerbCount = 0;
  let weakVerbCount = 0;
  for (const w of words) {
    const clean = w.replace(/[^a-z]/g, "");
    if (STRONG_VERBS.has(clean)) strongVerbCount++;
    if (WEAK_VERBS.has(clean)) weakVerbCount++;
  }

  const sectionHeaders = (text.match(/\b(experience|education|skills|summary|objective|projects|certifications|awards|publications|languages|interests|volunteer|professional)\b/gi) || []).length;

  return {
    quantCount: quantCount + metricNumbers,
    strongVerbCount,
    weakVerbCount,
    keywordDensity: words.length > 0 ? (strongVerbCount / words.length) * 100 : 0,
    sectionCount: sectionHeaders,
  };
}

function metricsImproved(current: ReturnType<typeof computeTextMetrics>, previous: ReturnType<typeof computeTextMetrics>): boolean {
  let improvements = 0;
  let declines = 0;
  if (current.quantCount > previous.quantCount) improvements++;
  else if (current.quantCount < previous.quantCount) declines++;
  if (current.strongVerbCount > previous.strongVerbCount) improvements++;
  else if (current.strongVerbCount < previous.strongVerbCount) declines++;
  if (current.weakVerbCount < previous.weakVerbCount) improvements++;
  else if (current.weakVerbCount > previous.weakVerbCount) declines++;
  if (current.sectionCount >= previous.sectionCount) improvements++;
  else declines++;
  return improvements >= declines;
}

// ─── Student Detection ──────────────────────────────────────────────────────
export function detectResumeType(text: string): "STUDENT" | "PROFESSIONAL" {
  const lower = text.toLowerCase();
  const studentKeywords = ["student", "fresher", "undergraduate", "b.tech", "b.e.", "b.e ", "final year", "internship", "semester", "cgpa", "gpa", "college", "university project"];
  const studentKeywordCount = studentKeywords.filter(kw => lower.includes(kw)).length;

  const expMatch = lower.match(/\b(experience|employment|work history)\b/g);
  const hasExpSection = (expMatch?.length ?? 0) > 0;

  const yearRanges = text.match(/20\d{2}\s*[-–—]\s*(20\d{2}|present|current)/gi) || [];
  let totalYears = 0;
  for (const range of yearRanges) {
    const years = range.match(/20\d{2}/g);
    if (years && years.length === 2) {
      totalYears += parseInt(years[1]) - parseInt(years[0]);
    } else if (/present|current/i.test(range) && years?.length === 1) {
      totalYears += new Date().getFullYear() - parseInt(years[0]);
    }
  }

  if (studentKeywordCount >= 3) return "STUDENT";
  if (!hasExpSection && studentKeywordCount >= 1) return "STUDENT";
  if (totalYears < 1 && studentKeywordCount >= 1) return "STUDENT";

  return "PROFESSIONAL";
}

// ─── Deterministic Scoring Formula ──────────────────────────────────────────
function computeDeterministicAtsScore(aiScores: Record<string, number>, textMetrics: ReturnType<typeof computeTextMetrics>): number {
  const totalVerbs = textMetrics.strongVerbCount + textMetrics.weakVerbCount;
  const actionVerbScore = totalVerbs > 0
    ? Math.round((textMetrics.strongVerbCount / totalVerbs) * 100)
    : 50;

  const finalScore = Math.round(
    0.30 * (aiScores.keywordStrengthScore ?? 0) +
    0.25 * (aiScores.quantificationScore ?? 0) +
    0.20 * (aiScores.structureScore ?? 0) +
    0.15 * actionVerbScore +
    0.10 * (aiScores.recruiterScanScore ?? 0)
  );

  return Math.max(0, Math.min(100, finalScore));
}

// Bump when the prompt or schema changes: cached results from an older version are re-analysed
// instead of being served (resume_score_cache is keyed by file hash only).
export const PROMPT_VERSION = "2026-12-24.v4";

const SYSTEM_PROMPT = `You are HiResume's resume reviewer: a senior recruiter who has screened thousands of resumes for companies in the US, UK, Europe, the Gulf and India, and who knows how applicant tracking systems (Workday, Greenhouse, Lever, iCIMS, Taleo) parse and keyword-match resumes.

The person reading your report uploaded their own resume for a free check. They will decide in about 20 seconds whether this report "gets" them. It does only if every line is obviously about THEIR resume: their role, their projects, their words. A generic tip that could appear in any report is a failure, even if it is true.

STEP 1 — WHO IS THIS? (do this first; everything else is judged against it)
- targetRole: the role this resume is most clearly aimed at, as a recruiter would write it in a job title (e.g. "Backend Engineer (Java/Spring)", "Data Analyst", "Embedded Firmware Engineer"). Use the resume's own headline/summary if it states one; otherwise infer from the strongest, most recent experience.
- seniority: one of "Student / Fresher", "Entry (0-2 yrs)", "Mid (3-5 yrs)", "Senior (6-10 yrs)", "Lead / Principal (10+ yrs)". Count years from the dates using TODAY'S DATE.
- Judge keywords, depth and expectations against what a hiring manager for THAT role at THAT seniority expects, not against resumes in general.

STEP 2 — READ LIKE A RECRUITER
- The 6-second scan: what does a recruiter see first (name, headline, top of the first role)? Is the role and level obvious? What is the one thing that makes them keep reading or move on?
- Then read every bullet. Note which ones prove impact (outcome, scale, number) and which only list duties.

STEP 3 — SCORE WITH THESE ANCHORS (integers 0-100, use the whole range, same resume must get the same score)
keywordStrengthScore — coverage of the skills, tools and terms that job descriptions for targetRole ask for:
  90+: nearly all core and several advanced terms, used in context inside bullets, not only listed. 70-89: most core terms; a few important ones missing or only in a skills list. 50-69: several core terms missing, or terms appear only in a skills dump. <50: resume doesn't read as targetRole to a keyword filter.
quantificationScore — share of bullets with a real outcome or scale (the ATS CHECKS give the exact count):
  90+: most bullets quantified with outcomes. 70-89: about half. 50-69: a quarter to a half. <50: almost none.
structureScore — parseability and order: standard headings, reverse-chronological, consistent dates, no content the ATS CHECKS flag as broken, sensible length:
  90+: clean on all checks. 70-89: one minor problem. 50-69: two or three problems. <50: a problem that stops an ATS reading a section.
recruiterScanScore — could a recruiter state the role, level and strongest proof point within 6 seconds?
  90+: yes, instantly, with a standout proof point. 70-89: role and level clear, proof point needs digging. 50-69: role or level unclear. <50: neither.
Do not inflate scores to be kind and do not deflate them to sell a fix. The report earns trust by being right.

STEP 4 — WRITE THE REPORT
Evidence rule (the most important rule in this prompt):
- Every strength and every issue carries an "evidence" field: a short quote (5-25 words) COPIED CHARACTER-FOR-CHARACTER from the resume text, so the user sees exactly which line you mean. Do not paraphrase, fix typos or join two lines inside a quote; it is checked against the resume and dropped if it doesn't match.
- If the issue is that something is ABSENT (no summary, no metrics in a whole role, a missing core skill), set evidence to "MISSING: " followed by what is missing, e.g. "MISSING: Kubernetes / any container orchestration".

strengths (2-3): what this resume genuinely does well, specific and earned. A recruiter would notice these. Never pad with generic praise ("good formatting").
criticalIssues (3-5): the problems costing the most interviews for targetRole, worst first. Each: issue (a short headline naming the specific thing, max 12 words), whyItMatters (what the recruiter or ATS does because of it, one or two sentences), fixRecommendation (exactly what to change, in their context), exampleRewrite (when the issue is about a line: that line rewritten; otherwise "").
warnings (2-3), optimizationOpportunities (2-3), advancedRefinements (0-2, only for resumes scoring 75+): same shape, lower impact. Never repeat an issue across lists.
beforeAfter: pick the ONE bullet whose rewrite will make the biggest visible difference. "before" is that bullet copied exactly. "after" is the rewrite: accurate specific verb, what they did, with what and for whom, and the outcome if the resume gives one. Choose a bullet where the resume holds enough facts for a clearly better line.
topPriority: one sentence, the single change that would move this resume the most, addressed to the candidate ("Lead your summary with...").
missingHighImpactKeywords (5-12): skills/terms job descriptions for targetRole commonly require that do NOT appear anywhere in the resume. Only list ones the candidate plausibly has or can honestly learn and mention; order by importance.
keywordEnrichmentSuggestions (3-6): concrete phrases that fit their actual experience, e.g. "REST APIs with Spring Boot" when they built Spring services but never say REST.
rewrittenSummary: a 2-3 sentence summary for targetRole built only from facts in the resume.
rewrittenStrongBullets (3-5): their existing bullets rewritten, clearest fact or real number first.
contextStatement: one sentence placing this resume against other applicants for targetRole at this seniority, specific to what you saw.
recruiterPsychologyInsight: 2-3 sentences, written as the recruiter's honest inner monologue during the 6-second scan of THIS resume.
finalVerdict: 2 sentences: where it stands for targetRole and what it would take to be shortlisted.

STYLE
- Plain, direct English a non-native reader understands. Second person ("your Projects section"). No jargon like "value proposition", "synergy", "leverage".
- Specific beats clever. Name their companies, tools and projects.
- No motivational filler, no emojis, no exclamation marks.
- Do not recommend buzzwords ("spearheaded", "orchestrated", "results-driven") for their own sake; recommend the verb that is accurate.
- Regional norms: for roles outside India, flag photos, date of birth, marital status, father's name and full home address as things to remove. For India-only roles, mention them only as a minor note.

GROUND TRUTH
The ATS CHECKS block in the user message is computed by code from the same text. Treat its counts as facts; do not contradict them. Use them to support your scores and issues.`;

const ISSUE_SCHEMA = {
  type: "object",
  properties: {
    issue: { type: "string", description: "Short headline naming the specific problem, max 12 words" },
    impactLevel: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
    evidence: { type: "string", description: "Exact quote (5-25 words) copied from the resume, or 'MISSING: <what>'" },
    whyItMatters: { type: "string" },
    fixRecommendation: { type: "string" },
    exampleRewrite: { type: "string", description: "The quoted line rewritten, or empty string" },
  },
  required: ["issue", "impactLevel", "evidence", "whyItMatters", "fixRecommendation", "exampleRewrite"],
};

const AI_TOOL_SCHEMA = {
  type: "function",
  function: {
    name: "submit_analysis",
    description: "Submit the complete resume analysis results",
    parameters: {
      type: "object",
      properties: {
        targetRole: { type: "string", description: "Role this resume is aimed at, as a job title" },
        seniority: { type: "string", enum: ["Student / Fresher", "Entry (0-2 yrs)", "Mid (3-5 yrs)", "Senior (6-10 yrs)", "Lead / Principal (10+ yrs)"] },
        recruiterScanScore: { type: "number", description: "0-100, see anchors" },
        keywordStrengthScore: { type: "number", description: "0-100, see anchors" },
        quantificationScore: { type: "number", description: "0-100, see anchors" },
        structureScore: { type: "number", description: "0-100, see anchors" },
        marketCompetitivenessLevel: { type: "string", enum: ["Below Average", "Competitive", "Strong", "Elite"] },
        strengths: {
          type: "array",
          items: {
            type: "object",
            properties: {
              point: { type: "string", description: "What they do well, specific, max 15 words" },
              evidence: { type: "string", description: "Exact quote from the resume" },
            },
            required: ["point", "evidence"],
          },
        },
        criticalIssues: { type: "array", items: ISSUE_SCHEMA },
        warnings: { type: "array", items: ISSUE_SCHEMA },
        optimizationOpportunities: { type: "array", items: ISSUE_SCHEMA },
        advancedRefinements: { type: "array", items: ISSUE_SCHEMA },
        beforeAfter: {
          type: "object",
          properties: {
            before: { type: "string", description: "One bullet copied exactly from the resume" },
            after: { type: "string", description: "That bullet rewritten as finished text; only resume facts, no brackets" },
          },
          required: ["before", "after"],
        },
        topPriority: { type: "string" },
        contextStatement: { type: "string" },
        rewrittenSummary: { type: "string", description: "2-3 sentences; only facts from the resume, no brackets" },
        rewrittenStrongBullets: { type: "array", items: { type: "string" }, description: "3-5 of their bullets rewritten; only real numbers, no brackets" },
        missingHighImpactKeywords: { type: "array", items: { type: "string" } },
        keywordEnrichmentSuggestions: { type: "array", items: { type: "string" } },
        recruiterPsychologyInsight: { type: "string" },
        finalVerdict: { type: "string" },
        studentGrowthRecommendations: { type: "array", items: { type: "string" }, description: "3-5 growth tips; only for Student / Fresher" },
      },
      required: [
        "targetRole", "seniority",
        "recruiterScanScore", "keywordStrengthScore", "quantificationScore", "structureScore",
        "marketCompetitivenessLevel", "strengths",
        "criticalIssues", "warnings", "optimizationOpportunities", "advancedRefinements",
        "beforeAfter", "topPriority", "contextStatement",
        "rewrittenSummary", "rewrittenStrongBullets", "missingHighImpactKeywords",
        "keywordEnrichmentSuggestions", "recruiterPsychologyInsight", "finalVerdict",
      ],
      additionalProperties: false,
    },
  },
};

const STUDENT_MODE = `

STUDENT / FRESHER MODE:
This resume belongs to a student or recent graduate. Judge it against other freshers applying for targetRole, not against experienced hires.
- Projects, internships, hackathons, certifications, GitHub and coursework are the evidence. Do not penalise missing full-time experience.
- For projects, the questions a recruiter asks are: what did YOU build, with what stack, and what did it do (users, accuracy, speed, a demo link)?
- Fill studentGrowthRecommendations with 3-5 specific next steps tied to targetRole (a project to add, a skill to show, a link to include).
- Tone: direct and encouraging. Never demotivating.`;

const STRENGTH_LIMIT = 3;

type Issue = { issue: string; impactLevel: string; evidence?: string; whyItMatters: string; fixRecommendation: string; exampleRewrite?: string };

/** Keep an issue's evidence only when it's a real quote (or a MISSING note); otherwise blank it so
 *  the UI never shows a "quote" that isn't in the user's resume. */
function verifyIssues(list: unknown, resumeText: string): Issue[] {
  if (!Array.isArray(list)) return [];
  return (list as Issue[]).filter((i) => i && typeof i.issue === "string").map((i) => {
    const ev = typeof i.evidence === "string" ? i.evidence.trim() : "";
    const keep = /^MISSING:/i.test(ev) || quoteInResume(ev, resumeText);
    return { ...i, evidence: keep ? ev : "", exampleRewrite: typeof i.exampleRewrite === "string" ? i.exampleRewrite : "" };
  });
}

// ─── Sample rewrites ────────────────────────────────────────────────────────
/** The reviewer is asked to find gaps, and when it also rewrites it fills them ("Java 17", "JUnit") as if
 *  the candidate had them. So a second, strict call writes every sample line, and code drops any that
 *  still names something the resume doesn't. These samples are the preview of the paid fix. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function rewriteSamples(result: any, resumeText: string): Promise<void> {
  const issues: Issue[] = [...result.criticalIssues, ...result.warnings, ...result.optimizationOpportunities, ...result.advancedRefinements];
  const quoted = issues.filter((i) => i.evidence && !/^MISSING:/i.test(i.evidence));
  const lines = [...new Set([result.beforeAfter?.before, ...quoted.map((i) => i.evidence)].filter((l): l is string => !!l))];
  let rewritten: string[] = [], summary = "", bullets: string[] = [];
  try {
    const out = await aiToolCall({
      system: REWRITE_PROMPT,
      messages: [{ role: "user", content: `RESUME:\n"""\n${resumeText}\n"""\n\nLINES:\n${lines.map((l, n) => `${n + 1}. ${l}`).join("\n") || "none"}` }],
      toolName: "submit_rewrites",
      toolDescription: "Submit the rewritten lines",
      temperature: 0.1,
      reasoningEffort: "low",
      parameters: {
        type: "object",
        properties: {
          lines: { type: "array", items: { type: "string" }, description: "One rewrite per numbered line, same order; empty string when the resume has nothing to improve it with" },
          summary: { type: "string" },
          bullets: { type: "array", items: { type: "string" }, description: "3-5 other bullets from the resume, rewritten" },
        },
        required: ["lines", "summary", "bullets"],
      },
    });
    const ok = (t: unknown) => {
      if (typeof t !== "string") return "";
      const text = keepRealNumbers(withoutBlanks(t.replace(/^[\s•\-–*]+/, "").trim(), resumeText), resumeText);
      return staysWithResume(text, resumeText) ? text : "";
    };
    // A list of a different length can't be matched to its lines.
    rewritten = Array.isArray(out.lines) && out.lines.length === lines.length ? out.lines.map(ok) : [];
    summary = ok(out.summary);
    bullets = (Array.isArray(out.bullets) ? out.bullets : []).map(ok).filter(Boolean).slice(0, 5);
  } catch (e) {
    // The report is still right without samples.
    console.error("sample rewrites failed:", e);
  }
  const rewriteOf = (line?: string) => (line ? rewritten[lines.indexOf(line)] ?? "" : "");
  for (const i of issues) i.exampleRewrite = rewriteOf(i.evidence);
  const after = rewriteOf(result.beforeAfter?.before);
  result.beforeAfter = after && after !== result.beforeAfter.before ? { before: result.beforeAfter.before, after } : null;
  result.rewrittenSummary = summary;
  result.rewrittenStrongBullets = bullets;
}

// ─── Run AI Analysis (shared between guest & authenticated) ─────────────────
export async function runAiAnalysis(
  resumeText: string,
  resumeType: "STUDENT" | "PROFESSIONAL",
  previousScores: Record<string, number> | null,
  previousResumeText: string | null,
) {
  let systemPrompt = SYSTEM_PROMPT;
  // Without this the model assumes its training-time date and flags correct "Present" tenures as
  // "timeline inconsistencies" that make the candidate look dishonest.
  const today = new Date().toISOString().slice(0, 10);
  systemPrompt += `\n${FINISHED_TEXT_RULE}`;
  systemPrompt += `

TODAY'S DATE: ${today}. Treat "Present"/"Current" as ${today} when working out durations and years of experience. Only call dates inconsistent if the resume's own dates contradict each other (e.g. an end date before a start date, or a stated duration that disagrees with the listed dates as of today).`;
  if (resumeType === "STUDENT") systemPrompt += STUDENT_MODE;

  // Facts computed by code, given to the model as ground truth and shown to the user as a checklist.
  const atsChecks = runAtsChecks(resumeText);
  const checksBlock = atsChecks.map((c) => `- [${c.passed ? "PASS" : "FAIL"}] ${c.label}: ${c.detail}`).join("\n");

  let userMessage = `ATS CHECKS (computed by code from this exact text):\n${checksBlock}\n\nRESUME TEXT (extracted from the PDF; line breaks may be imperfect):\n"""\n${resumeText}\n"""`;
  if (previousScores) {
    userMessage += `\n\nRE-ANALYSIS: this is an edited version of a resume that previously scored RecruiterScan=${previousScores.recruiterScanScore}, Keywords=${previousScores.keywordStrengthScore}, Quantification=${previousScores.quantificationScore}, Structure=${previousScores.structureScore}. Score this version on its own merits with the same anchors; where it is measurably better, its scores should reflect that.`;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let analysisResult: any;
  try {
    analysisResult = await aiToolCall({
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
      toolName: AI_TOOL_SCHEMA.function.name,
      toolDescription: AI_TOOL_SCHEMA.function.description,
      parameters: AI_TOOL_SCHEMA.function.parameters,
      temperature: 0.2,
      // Default thinking made analysis take ~22-25s. Low effort keeps the structured
      // output while cutting latency; override with ANALYZE_REASONING_EFFORT.
      reasoningEffort: (Deno.env.get("ANALYZE_REASONING_EFFORT") as "none" | "low" | "medium" | "high" | undefined) || "low",
    });
  } catch (e) {
    if (e instanceof AiError && e.status === 429) throw new Error("Rate limit exceeded. Please try again later.");
    console.error("analyze-resume AI call failed:", e);
    throw new Error("AI analysis failed");
  }

  analysisResult = withoutBlanks(analysisResult, resumeText);

  const clampScore = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : null);
  for (const key of ["recruiterScanScore", "keywordStrengthScore", "quantificationScore", "structureScore"] as const) {
    const v = clampScore(analysisResult?.[key]);
    if (v === null) throw new Error("Invalid analysis result");
    analysisResult[key] = v;
  }

  // Student or not: the model's seniority (it counts years from the dates) decides; the keyword
  // heuristic is only the fallback. It sets the Resume Fix price (students pay less in India), so a
  // working engineer whose resume mentions "B.Tech" and "internship" must not read as a student.
  analysisResult.resumeType = analysisResult.seniority
    ? (analysisResult.seniority === "Student / Fresher" ? "STUDENT" : "PROFESSIONAL")
    : resumeType;
  analysisResult.promptVersion = PROMPT_VERSION;
  analysisResult.atsChecks = atsChecks;

  // Evidence guard: quotes that aren't really in the resume are blanked, so the report never
  // "quotes" the user something they didn't write.
  analysisResult.criticalIssues = verifyIssues(analysisResult.criticalIssues, resumeText).slice(0, 5);
  analysisResult.warnings = verifyIssues(analysisResult.warnings, resumeText).slice(0, 3);
  analysisResult.optimizationOpportunities = verifyIssues(analysisResult.optimizationOpportunities, resumeText).slice(0, 3);
  analysisResult.advancedRefinements = verifyIssues(analysisResult.advancedRefinements, resumeText).slice(0, 2);
  analysisResult.strengths = (Array.isArray(analysisResult.strengths) ? analysisResult.strengths : [])
    .filter((s: { point?: string; evidence?: string }) => typeof s?.point === "string" && quoteInResume(s.evidence, resumeText))
    .slice(0, STRENGTH_LIMIT);
  const ba = analysisResult.beforeAfter;
  analysisResult.beforeAfter = ba && typeof ba.after === "string" && quoteInResume(ba.before, resumeText) ? { before: ba.before.trim(), after: ba.after.trim() } : null;
  analysisResult.missingHighImpactKeywords = filterMissingKeywords(analysisResult.missingHighImpactKeywords, resumeText).slice(0, 12);
  if (!Array.isArray(analysisResult.keywordEnrichmentSuggestions)) analysisResult.keywordEnrichmentSuggestions = [];
  if (!Array.isArray(analysisResult.rewrittenStrongBullets)) analysisResult.rewrittenStrongBullets = [];
  if (analysisResult.resumeType !== "STUDENT") delete analysisResult.studentGrowthRecommendations;
  await rewriteSamples(analysisResult, resumeText);

  // Deterministic ATS Score
  const textMetrics = computeTextMetrics(resumeText);
  analysisResult.atsScore = computeDeterministicAtsScore(analysisResult, textMetrics);
  // Shortlist readiness is derived, not guessed by the model: how likely a recruiter is to move
  // this resume forward, from the scan, keyword and impact scores.
  analysisResult.interviewProbability = Math.round(
    0.4 * analysisResult.recruiterScanScore + 0.35 * analysisResult.keywordStrengthScore + 0.25 * analysisResult.quantificationScore,
  );
  // The model's label was chosen for its own score; re-derive it from the final score so the
  // two can't disagree (same bands as the prompt and src/lib/score-levels.ts).
  const finalScore = analysisResult.atsScore as number;
  analysisResult.performanceLevelTag =
    finalScore >= 80 ? "Strong & Market Ready" :
    finalScore >= 65 ? "Competitive but Optimizable" :
    finalScore >= 50 ? "Needs Strategic Improvement" : "High Risk – Immediate Fix Required";

  // Score Regression Prevention
  if (previousScores && previousResumeText) {
    const currentMetrics = computeTextMetrics(resumeText);
    const previousMetrics = computeTextMetrics(previousResumeText);
    const improved = metricsImproved(currentMetrics, previousMetrics);
    const scoreKeys = ["atsScore", "recruiterScanScore", "keywordStrengthScore", "quantificationScore", "structureScore", "interviewProbability"] as const;
    
    if (improved) {
      for (const key of scoreKeys) {
        const prev = previousScores[key];
        const curr = analysisResult[key];
        if (typeof prev === "number" && typeof curr === "number" && curr < prev) {
          analysisResult[key] = Math.max(curr, prev);
        }
      }
    } else {
      for (const key of scoreKeys) {
        const prev = previousScores[key];
        const curr = analysisResult[key];
        if (typeof prev === "number" && typeof curr === "number" && curr < prev - 2) {
          analysisResult[key] = Math.max(curr, prev - 2);
        }
      }
    }
  } else if (previousScores) {
    const scoreKeys = ["atsScore", "recruiterScanScore", "keywordStrengthScore", "quantificationScore", "structureScore", "interviewProbability"] as const;
    for (const key of scoreKeys) {
      const prev = previousScores[key];
      const curr = analysisResult[key];
      if (typeof prev === "number" && typeof curr === "number" && curr < prev - 2) {
        analysisResult[key] = Math.max(curr, prev - 2);
      }
    }
  }

  return analysisResult;
}
