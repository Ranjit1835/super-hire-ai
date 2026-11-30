import { describe, expect, it } from "vitest";
import {
  bulletLines, filterMissingKeywords, quoteInResume, runAtsChecks,
} from "../../functions/_shared/resume-checks.ts";

const GOOD = `Priya Sharma
priya.sharma@example.com | +1 415 555 0134 | linkedin.com/in/priyasharma
Backend Engineer

Experience
Acme Payments, Software Engineer, 2021 – Present
• Built a Kafka event pipeline that cut settlement time from 6 hours to 40 minutes
• Reduced API p99 latency by 35% by adding Redis caching to the checkout service
• Led migration of 14 services from EC2 to Kubernetes with zero downtime
• Wrote the on-call runbook adopted by 3 teams

Education
B.Tech, Computer Science, 2017 – 2021

Skills
Java, Spring Boot, Kafka, PostgreSQL, Redis, Kubernetes, AWS
` + " Designed and shipped internal tooling for payment reconciliation across regions.".repeat(30);

const WEAK = `Ravi Kumar
Date of Birth: 01/01/2000   Marital Status: Single
Objective
I am a hard working person and my goal is to grow.
Projects
- Responsible for frontend of college website
- Worked on a chat application using React
- Helped team in testing`;

const byId = (text: string) => Object.fromEntries(runAtsChecks(text).map((c) => [c.id, c]));

describe("runAtsChecks", () => {
  it("passes a clean, quantified resume", () => {
    const c = byId(GOOD);
    expect(c.contact.passed).toBe(true);
    expect(c.links.passed).toBe(true);
    expect(c.sections.passed).toBe(true);
    expect(c.metrics.passed).toBe(true);
    expect(c.personal.passed).toBe(true);
    expect(c.pronouns.passed).toBe(true);
  });

  it("flags the problems a weak fresher resume has", () => {
    const c = byId(WEAK);
    expect(c.contact.passed).toBe(false);
    expect(c.contact.detail).toMatch(/email/);
    expect(c.personal.passed).toBe(false);
    expect(c.pronouns.passed).toBe(false);
    expect(c["weak-phrases"].passed).toBe(false);
    expect(c.metrics.passed).toBe(false);
    expect(c.length.passed).toBe(false);
    expect(c.sections.detail).toMatch(/Education/);
  });

  it("reports the exact share of bullets with numbers", () => {
    expect(byId(GOOD).metrics.detail).toContain("4 of 4 bullets (100%)");
  });
});

describe("bulletLines", () => {
  it("strips bullet markers", () => {
    expect(bulletLines(GOOD)[0]).toBe("Built a Kafka event pipeline that cut settlement time from 6 hours to 40 minutes");
  });
});

describe("quoteInResume", () => {
  it("accepts an exact quote despite spacing, curly quotes and dash style", () => {
    expect(quoteInResume("Reduced API p99 latency  by 35% by adding Redis caching", GOOD)).toBe(true);
    expect(quoteInResume("Acme Payments, Software Engineer, 2021 — Present", GOOD)).toBe(true);
  });
  it("rejects paraphrases and tiny fragments", () => {
    expect(quoteInResume("Lowered API latency by 35% using Redis", GOOD)).toBe(false);
    expect(quoteInResume("Java", GOOD)).toBe(false);
    expect(quoteInResume(undefined, GOOD)).toBe(false);
  });
});

describe("filterMissingKeywords", () => {
  it("drops keywords already in the resume and duplicates", () => {
    expect(filterMissingKeywords(["Kafka", "Terraform", "terraform", "gRPC", 3, ""], GOOD)).toEqual(["Terraform", "gRPC"]);
  });
  it("handles non-arrays", () => {
    expect(filterMissingKeywords(null, GOOD)).toEqual([]);
  });
});
