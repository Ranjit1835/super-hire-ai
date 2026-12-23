// @vitest-environment node
import { describe, it, expect } from "vitest";
import { scoreJobMatch, targetJobPrompt, termInResume } from "../../functions/_shared/job-match";
import { guestFixMail } from "../../functions/_shared/fix-mail";

const resume = "Built REST APIs with Java and Node.js on K8s. Unit-testing, C++ and data pipelines.".toLowerCase();

describe("termInResume", () => {
  it("matches whole terms only", () => {
    expect(termInResume("Java", "javascript developer")).toBe(false);
    expect(termInResume("C", resume)).toBe(false);
    for (const t of ["Java", "C++", "Node.js", "unit testing", "REST API", "data pipeline"]) expect(termInResume(t, resume), t).toBe(true);
  });
});

describe("scoreJobMatch", () => {
  it("counts required terms double and accepts other spellings", () => {
    const m = scoreJobMatch("Backend Engineer", [
      { term: "Java", also: [], required: true }, { term: "Kubernetes", also: ["K8s"], required: true },
      { term: "Terraform", also: [], required: true }, { term: "Kafka", also: [], required: false }, { term: "java", also: [], required: true },
    ], resume);
    expect(m).toEqual({ jobTitle: "Backend Engineer", score: 57, found: ["Java", "Kubernetes"], missing: ["Terraform"], niceToHave: ["Kafka"] });
    expect(targetJobPrompt(m)).toMatch(/Never add a skill/);
  });
  it("survives junk from the model", () => {
    expect(scoreJobMatch(null, "x", resume).score).toBe(0);
    expect(scoreJobMatch(null, [null, { term: 3 }, { term: "" }], resume).found).toEqual([]);
    expect(targetJobPrompt(null)).toBe("");
  });
});

describe("guestFixMail", () => {
  it("carries the buyer's own link", () => {
    const m = guestFixMail("a@x.in", "tok-1");
    expect(m.to).toBe("a@x.in");
    expect(m.text).toContain("https://hiresume.in/fix/guest/tok-1");
    expect(m.html).toContain("https://hiresume.in/fix/guest/tok-1");
  });
});
