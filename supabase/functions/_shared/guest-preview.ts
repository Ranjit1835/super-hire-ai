// What a visitor sees before signing in: what the resume was judged as, one real problem (with
// their own line quoted), one of their bullets rewritten, the ATS checklist and a few missing
// keywords, so it's obvious the report read *their* resume and the free account has something
// behind it. The fix for the problem and everything else in the report stay behind the sign-in.

interface PreviewIssue {
  issue?: string;
  whyItMatters?: string;
  evidence?: string;
}

interface PreviewSource {
  criticalIssues?: PreviewIssue[];
  warnings?: PreviewIssue[];
  optimizationOpportunities?: PreviewIssue[];
  missingHighImpactKeywords?: string[];
  targetRole?: string;
  seniority?: string;
  beforeAfter?: { before?: string; after?: string } | null;
  strengths?: unknown[];
  atsChecks?: { id: string; label: string; passed: boolean; detail: string }[];
}

const KEYWORDS_SHOWN = 3;

export function guestPreview(result: PreviewSource | null | undefined) {
  const top = result?.criticalIssues?.[0] ?? result?.warnings?.[0] ?? result?.optimizationOpportunities?.[0];
  const keywords = Array.isArray(result?.missingHighImpactKeywords) ? result.missingHighImpactKeywords : [];
  const ba = result?.beforeAfter;
  return {
    topIssue: top?.issue
      ? { issue: top.issue, whyItMatters: top.whyItMatters ?? "", ...(top.evidence ? { evidence: top.evidence } : {}) }
      : null,
    missingKeywords: keywords.slice(0, KEYWORDS_SHOWN),
    missingKeywordsCount: keywords.length,
    targetRole: result?.targetRole ?? null,
    seniority: result?.seniority ?? null,
    beforeAfter: ba?.before && ba.after ? { before: ba.before, after: ba.after } : null,
    strengthsCount: Array.isArray(result?.strengths) ? result.strengths.length : 0,
    atsChecks: Array.isArray(result?.atsChecks) ? result.atsChecks : [],
  };
}
