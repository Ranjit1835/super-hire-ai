// @vitest-environment node
import { describe, it, expect } from "vitest";
import { scoreJobMatch, targetJobPrompt, termInResume } from "../../functions/_shared/job-match";
import { FIX_PROMPT, keepRealNumbers, staysWithResume, withoutBlanks } from "../../functions/_shared/fix-prompt";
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
  const found = (term: string, text: string) => scoreJobMatch("x", [{ term, also: [], required: true }], text).found.length === 1;
  it("sees through filler words, but not to a different skill", () => {
    expect(found("REST API design", "Built REST APIs")).toBe(true);
    expect(found("Java programming", "Java, SQL")).toBe(true);
    expect(found("Web development", "web portal")).toBe(false);
    expect(found("Java programming", "JavaScript")).toBe(false);
  });
  it("knows how degrees are written", () => {
    const cs = "Bachelor's Degree in Computer Science";
    for (const r of ["B.Tech, Computer Science, JNTU", "B.E. (CSE)", "BSc Information Technology", "MCA, 2020 software"]) expect(found(cs, r), r).toBe(true);
    expect(found("Bachelor's degree in computer science or related field", "B.Tech in CSE")).toBe(true);
    expect(found(cs, "B.Com, Accounting")).toBe(false);
    expect(found(cs, "To be a software tester")).toBe(false);
    expect(found("Master's degree in Data Science", "B.Tech Data Science")).toBe(false);
    expect(found("Master Data Management", "Master data management at SAP")).toBe(true);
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

describe("Resume Fix wording", () => {
  it("puts back the resume's own number", () => {
    const resume = "Used by 300 students, 40+ tests, phone +91 90000, over 20 stores";
    expect(keepRealNumbers({ a: ["300+ users", "over 300 users", "40+ tests", "over 20 stores", "C++ and 2+ years"], phone: "91+", n: null }, resume))
      .toEqual({ a: ["300 users", "300 users", "40+ tests", "over 20 stores", "C++ and 2+ years"], phone: "91+", n: null });
  });
  it("asks for a finished resume", () => {
    expect(FIX_PROMPT).toMatch(/Never invent, estimate or round up/);
    expect(FIX_PROMPT).toMatch(/Never write a blank/);
  });
  it("removes blanks the model still wrote, and keeps the sentence readable", () => {
    const clean = (s: string, resume = "") => withoutBlanks({ b: [s] }, resume).b[0];
    expect(clean("Developed [number of] REST APIs in Java.")).toBe("Developed REST APIs in Java.");
    expect(clean("Built billing APIs, improving throughput by [X%].")).toBe("Built billing APIs.");
    expect(clean("Reduced report time by [X%]")).toBe("Reduced report time");
    expect(clean("Built an app, used by [N] users across 12 stores.")).toBe("Built an app, used by users across 12 stores.");
    expect(clean("Cut costs by [X%], serving 12 stores.")).toBe("Cut costs, serving 12 stores.");
    expect(clean("Tools: [AWS] and [X]", "Tools: [AWS]")).toBe("Tools: [AWS] and");
    expect(withoutBlanks({ b: ["[X%]", "ok"], n: null }, "")).toEqual({ b: ["ok"], n: null });
  });
  it("spots a rewrite that names something the resume doesn't", () => {
    const resume = "Example Systems, 2024. Worked on REST APIs in Java and Spring Boot. SQL reports used by 12 stores. B.Tech, Node.js, C++, UI/UX";
    for (const t of ["Developed REST APIs in Java and Spring Boot", "Wrote SQL reports used by 12 stores.", "Java developer. Built Node.js and C++ tools.", "Developed a REST API at Example Systems", "UI/UX work, B.Tech"]) expect(staysWithResume(t, resume), t).toBe(true);
    for (const t of ["Developed REST APIs in Java 17", "Tested with JUnit", "Used Docker", "Wrote reports for 20 stores", "Java developer. Used Kafka daily."]) expect(staysWithResume(t, resume), t).toBe(false);
  });
});
