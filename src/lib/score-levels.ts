// One mapping from ATS score to performance level, shared by every results view and the
// share card. Matches the bands in the analyze-resume prompt, which also enforces them
// server-side so a model-chosen label can't contradict the score.
export type PerformanceTone = "risk" | "improve" | "competitive" | "strong";

export interface PerformanceLevel {
  label: string;
  tone: PerformanceTone;
}

export function performanceLevel(score: number): PerformanceLevel {
  if (score >= 80) return { label: "Strong & Market Ready", tone: "strong" };
  if (score >= 65) return { label: "Competitive but Optimizable", tone: "competitive" };
  if (score >= 50) return { label: "Needs Strategic Improvement", tone: "improve" };
  return { label: "High Risk – Immediate Fix Required", tone: "risk" };
}

/** Text colour for the score number / ring accent. */
export const TONE_TEXT: Record<PerformanceTone, string> = {
  risk: "text-destructive",
  improve: "text-warning",
  competitive: "text-info",
  strong: "text-success",
};

/** Badge styles for the level label. */
export const TONE_BADGE: Record<PerformanceTone, string> = {
  risk: "bg-destructive/15 text-destructive border-destructive/25",
  improve: "bg-warning/15 text-warning border-warning/25",
  competitive: "bg-info/10 text-info border-info/25",
  strong: "bg-success/15 text-success border-success/25",
};
