// @vitest-environment node
import { describe, expect, it } from "vitest";
import { applyAnswers, cleanContent, linkFrom, phoneFrom, questionsFor } from "../../functions/_shared/fix-questions";

const app = "Built an attendance app in React";
const fix = { name: "Asha", summary: "s", experience: [{ title: "Dev", bullets: ["Wrote SQL reports used by 12 stores", "Tested releases"] }], projects: [{ name: "App", bullets: [app] }] };

describe("questionsFor", () => {
  it("asks only about bullets in the fix that have no number", () => {
    const questions = [{ bullet: app, ask: "How many people used it?" }, { bullet: "Made up line", ask: "How many of them?" }, { bullet: "Wrote SQL reports used by 12 stores", ask: "How many stores?" }, { bullet: app, ask: "Asked twice?" }];
    expect(questionsFor({ ...fix, questions })).toEqual([{ bullet: app, ask: "How many people used it?" }]);
  });
  it("still has questions for a fix written before there were any", () => {
    expect(questionsFor(fix).map((q) => q.bullet)).toEqual(["Tested releases", app]);
    expect(questionsFor({ ...fix, questions: [] })).toEqual([]);
  });
});

describe("applyAnswers", () => {
  const items = [{ bullet: app, answer: "300 students" }];
  it("puts the answer in the line", () => {
    const r = applyAnswers(fix, items, [`${app}, used by 300 students`]);
    expect(r.content.projects[0].bullets).toEqual([`${app}, used by 300 students`]);
    expect(r.unused).toEqual([]);
  });
  it.each([[`${app}, used by 500 students`], [`${app} and Kubernetes, used by 300 students`], [`${app}, used by [N] students`], [""], [app]])("doesn't use %j", (line) => {
    const r = applyAnswers(fix, items, [line]);
    expect(r.content.projects[0].bullets).toEqual([app]);
    expect(r.unused).toEqual([app]);
  });
  it("uses nothing when the lines can't be matched to the answers", () => {
    expect(applyAnswers(fix, items, ["a", "b"]).unused).toEqual([app]);
    expect(applyAnswers(fix, items, null).unused).toEqual([app]);
  });
});

it("checks the phone and the link", () => {
  expect(phoneFrom(" +91 98765 43210 ")).toBe("+91 98765 43210");
  expect(["12345", "call me 9876543210", "", null].map(phoneFrom)).toEqual([null, null, null, null]);
  expect(linkFrom("https://www.linkedin.com/in/asha-rao/")).toBe("linkedin.com/in/asha-rao");
  expect(linkFrom("asha.dev")).toBe("asha.dev");
  expect(["asha", "javascript:alert(1)", "my linkedin is asha", ""].map(linkFrom)).toEqual([null, null, null, null]);
});

it("keeps only the known fields of a resume sent by the page", () => {
  const c = cleanContent({ ...fix, isAdmin: true, skills: ["Java", 5, ""], experience: "x" });
  expect(c).not.toHaveProperty("isAdmin");
  expect(c.skills).toEqual(["Java"]);
  expect(c.experience).toEqual([]);
  expect(cleanContent(null).name).toBe("");
});
