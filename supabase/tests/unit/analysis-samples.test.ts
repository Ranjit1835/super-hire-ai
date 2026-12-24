// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("Deno", { env: { get: () => "x" } });
const { rewriteSamples } = await import("../../functions/_shared/analysis");

const resume = "Worked on REST APIs in Java\nResponsible for SQL reports used by 12 stores\nHelped with testing";
const report = () => ({
  criticalIssues: [{ issue: "a", evidence: "Worked on REST APIs in Java", exampleRewrite: "Built APIs in Java 17" }, { issue: "b", evidence: "MISSING: Docker", exampleRewrite: "Used Docker" }],
  warnings: [{ issue: "c", evidence: "Helped with testing", exampleRewrite: "Tested with JUnit" }], optimizationOpportunities: [], advancedRefinements: [],
  beforeAfter: { before: "Responsible for SQL reports used by 12 stores", after: "Created 12 custom reports" }, rewrittenSummary: "x", rewrittenStrongBullets: ["x"],
});
const reply = (args: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { tool_calls: [{ function: { name: "submit_rewrites", arguments: JSON.stringify(args) } }] } }] }))));

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => void vi.restoreAllMocks());

describe("rewriteSamples", () => {
  it("uses the strict rewrites and drops any that add a fact", async () => {
    reply({ lines: ["Wrote SQL reports used by 12 stores", "Developed REST APIs in Java", "Ran JUnit tests"], summary: "Java developer.", bullets: ["- Developed REST APIs in Java", "Used Kafka", 3] });
    const r = report();
    await rewriteSamples(r, resume);
    expect(r.beforeAfter).toEqual({ before: "Responsible for SQL reports used by 12 stores", after: "Wrote SQL reports used by 12 stores" });
    expect(r.criticalIssues.map((i) => i.exampleRewrite)).toEqual(["Developed REST APIs in Java", ""]);
    expect(r.warnings[0].exampleRewrite).toBe("");
    expect(r.rewrittenSummary).toBe("Java developer.");
    expect(r.rewrittenStrongBullets).toEqual(["Developed REST APIs in Java"]);
  });

  it("shows no samples rather than unchecked ones when the call fails or the lines don't line up", async () => {
    reply({ lines: ["only one"], summary: "", bullets: [] });
    const r = report();
    await rewriteSamples(r, resume);
    expect(r.beforeAfter).toBeNull();
    expect(r.criticalIssues[0].exampleRewrite).toBe("");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 400 })));
    const r2 = report();
    await rewriteSamples(r2, resume);
    expect(r2.beforeAfter).toBeNull();
  });
});
