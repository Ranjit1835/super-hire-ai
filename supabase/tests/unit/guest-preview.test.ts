import { describe, it, expect } from "vitest";
import { guestPreview } from "../../functions/_shared/guest-preview";

const issue = (name: string) => ({ issue: name, whyItMatters: `${name} why`, fixRecommendation: `${name} fix` });

describe("guestPreview", () => {
  it("shows the top critical issue without its fix", () => {
    const { topIssue } = guestPreview({ criticalIssues: [issue("a"), issue("b")], warnings: [issue("c")] });
    expect(topIssue).toEqual({ issue: "a", whyItMatters: "a why" });
    expect(JSON.stringify(topIssue)).not.toContain("fix");
  });

  it("falls back to a warning, then an optimization, for strong resumes", () => {
    expect(guestPreview({ criticalIssues: [], warnings: [issue("c")] }).topIssue?.issue).toBe("c");
    expect(guestPreview({ optimizationOpportunities: [issue("d")] }).topIssue?.issue).toBe("d");
  });

  it("shows three keywords and the real total", () => {
    const preview = guestPreview({ missingHighImpactKeywords: ["k1", "k2", "k3", "k4", "k5"] });
    expect(preview.missingKeywords).toEqual(["k1", "k2", "k3"]);
    expect(preview.missingKeywordsCount).toBe(5);
  });

  it("copes with an old result that has none of this", () => {
    expect(guestPreview(null)).toEqual({
      topIssue: null, missingKeywords: [], missingKeywordsCount: 0,
      targetRole: null, seniority: null, beforeAfter: null, strengthsCount: 0, atsChecks: [],
    });
    expect(guestPreview({ criticalIssues: [{ whyItMatters: "no title" }] }).topIssue).toBeNull();
  });

  it("passes the v2 hooks through: role, quoted evidence, one rewrite, checklist", () => {
    const preview = guestPreview({
      targetRole: "Data Analyst", seniority: "Entry (0-2 yrs)",
      criticalIssues: [{ issue: "No outcomes", whyItMatters: "why", evidence: "Worked on dashboards for sales team" }],
      beforeAfter: { before: "Worked on dashboards", after: "Built 5 Power BI dashboards" },
      strengths: [{}, {}],
      atsChecks: [{ id: "contact", label: "Email and phone number", passed: true, detail: "Both found." }],
    });
    expect(preview.targetRole).toBe("Data Analyst");
    expect(preview.topIssue).toEqual({ issue: "No outcomes", whyItMatters: "why", evidence: "Worked on dashboards for sales team" });
    expect(preview.beforeAfter).toEqual({ before: "Worked on dashboards", after: "Built 5 Power BI dashboards" });
    expect(preview.strengthsCount).toBe(2);
    expect(preview.atsChecks).toHaveLength(1);
  });

  it("drops a half-filled before/after", () => {
    expect(guestPreview({ beforeAfter: { before: "x" } }).beforeAfter).toBeNull();
  });
});
