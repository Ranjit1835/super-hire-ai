export interface AnalysisIssue {
  issue: string;
  impactLevel: "HIGH" | "MEDIUM" | "LOW";
  whyItMatters: string;
  fixRecommendation: string;
  /** Exact quote from the resume, or "MISSING: …". Empty on reports made before 2026-11-30. */
  evidence?: string;
  /** The quoted line rewritten; empty when the issue isn't about one line. */
  exampleRewrite?: string;
}

export interface AtsCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface Strength {
  point: string;
  evidence: string;
}

export interface AnalysisResult {
  atsScore: number;
  recruiterScanScore: number;
  keywordStrengthScore: number;
  quantificationScore: number;
  structureScore: number;
  interviewProbability: number;
  marketCompetitivenessLevel: "Below Average" | "Competitive" | "Strong" | "Elite";
  performanceLevelTag: string;
  contextStatement: string;
  criticalIssues: AnalysisIssue[];
  warnings: AnalysisIssue[];
  optimizationOpportunities: AnalysisIssue[];
  advancedRefinements: AnalysisIssue[];
  rewrittenSummary: string;
  rewrittenStrongBullets: string[];
  missingHighImpactKeywords: string[];
  keywordEnrichmentSuggestions: string[];
  recruiterPsychologyInsight: string;
  finalVerdict: string;
  resumeType?: "STUDENT" | "PROFESSIONAL";
  studentGrowthRecommendations?: string[];
  resumeRoast?: string;
  roastFixTips?: string[];
  // Added by prompt v2 (2026-11-30); absent on older reports, so every reader must treat them as optional.
  promptVersion?: string;
  targetRole?: string;
  seniority?: string;
  strengths?: Strength[];
  beforeAfter?: { before: string; after: string } | null;
  topPriority?: string;
  atsChecks?: AtsCheck[];
}
