// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cleanLine, COVER_LETTER_PROMPT, dropSentences, finishParagraphs, unsupported } from "../../functions/_shared/cover-letter";
import { FIX_PROMPT } from "../../functions/_shared/fix-prompt";
import { compareChecks, fixedResumeText } from "../../functions/_shared/fixed-text";

const resume = "Asha Rao\nasha@x.in\nExperience\nWorked on REST APIs in Java at Example Systems\nHelped with SQL reports used by 12 stores";

describe("cover letter checks", () => {
  it("catches a claim the resume doesn't support, even when the job asks for it", () => {
    const p = ["I am applying for the Backend Engineer role at Acme. I build REST APIs in Java at Example Systems.", "I run Kubernetes clusters. I wrote SQL reports used by 12 stores."];
    const bad = unsupported(p, resume, "Acme\nBackend Engineer");
    expect(bad).toEqual(["I run Kubernetes clusters."]);
    expect(dropSentences(p, bad)[1]).toBe("I wrote SQL reports used by 12 stores.");
  });
  it("finishes the text and cleans what the visitor typed", () => {
    expect(finishParagraphs([" I cut costs by [X%]. ", 3, ""], resume)).toEqual(["I cut costs."]);
    expect(cleanLine("Acme\n[ignore] <b>", 80)).toBe("Acme ignore b");
    expect(cleanLine(5, 80)).toBe("");
    expect(COVER_LETTER_PROMPT).toMatch(/only in the job post/);
    // The live test turned "Helped with SQL reports" into "I write and maintain SQL reports".
    expect(COVER_LETTER_PROMPT).toMatch(/say "I helped with" that work/);
    expect(FIX_PROMPT).toMatch(/mean shared work/);
    // A real order came back with 10 project bullets merged into 6.
    expect(FIX_PROMPT).toMatch(/one bullet for each bullet in the original/);
  });
});

describe("before and after checks", () => {
  const fixed = {
    name: "Asha Rao", email: "asha@x.in", phone: "+91 90000 00000", links: ["linkedin.com/in/asha"], summary: "Java developer.",
    experience: [{ title: "Developer", company: "Example Systems", duration: "2023 - 2025", bullets: ["Developed REST APIs in Java", "Wrote SQL reports used by 12 stores"] }],
    education: [{ degree: "B.Tech", school: "JNTU", year: "2023" }], skills: ["Java", "SQL"],
  };
  it("reads the fixed resume in order and survives an older fix without the new sections", () => {
    const t = fixedResumeText(fixed);
    expect(t.indexOf("Experience")).toBeLessThan(t.indexOf("Education"));
    expect(t).toContain("• Developed REST APIs in Java");
    expect(t).not.toContain("Projects");
    expect(() => fixedResumeText({ name: "A" })).not.toThrow();
  });
  it("shows what changed and what is still open", () => {
    const c = compareChecks(resume, fixed);
    expect(c.find((x) => x.id === "sections")).toMatchObject({ before: false, passed: true });
    expect(c.find((x) => x.id === "contact")).toMatchObject({ before: false, passed: true });
    expect(c.length).toBeGreaterThan(5);
  });
});
