// Facts only the candidate has: their phone, a profile link, and the number behind a bullet. We never guess
// them, so the fix page asks, and the answers go into the resume.
import { staysWithResume } from "./fix-prompt.ts";
import type { FixedResume } from "./make-fix.ts";

export interface FixQuestion { bullet: string; ask: string }
export const MAX_QUESTIONS = 3;
const FALLBACK_ASK = "Is there a real number for this? For example how many people, files or hours.";

const list = (v: unknown) => (Array.isArray(v) ? v : []);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

const allBullets = (c: FixedResume): string[] =>
  [...list(c.experience), ...list(c.projects)].flatMap((e) => list(e?.bullets)).filter((b): b is string => typeof b === "string");

/** Questions about bullets that are really in the fix and have no number yet. */
export function questionsFor(c: FixedResume): FixQuestion[] {
  const open = allBullets(c).filter((b) => !/\d/.test(b));
  const asked = new Set<string>();
  const good = list(c.questions).filter((q): q is FixQuestion => {
    const ok = typeof q?.bullet === "string" && open.includes(q.bullet) && !asked.has(q.bullet) && typeof q.ask === "string" && q.ask.trim().length > 5 && q.ask.length <= 160;
    if (ok) asked.add(q.bullet);
    return ok;
  });
  // Fixes written before the model suggested questions still get some.
  const rest = Array.isArray(c.questions) ? [] : open.map((bullet) => ({ bullet, ask: FALLBACK_ASK }));
  return [...good.map((q) => ({ bullet: q.bullet, ask: q.ask.trim() })), ...rest].slice(0, MAX_QUESTIONS);
}

/** The resume as the page sent it back (the buyer may have edited it): known fields only, sizes capped. */
export function cleanContent(raw: unknown): FixedResume {
  const c = (raw && typeof raw === "object" ? raw : {}) as FixedResume;
  const lines = (v: unknown, max = 600) => list(v).map((x) => text(x, max)).filter(Boolean).slice(0, 60);
  return {
    name: text(c.name, 120), email: text(c.email, 200), phone: text(c.phone, 40), summary: text(c.summary, 2000),
    experience: list(c.experience).slice(0, 25).map((e) => ({ title: text(e?.title, 200), company: text(e?.company, 200), duration: text(e?.duration, 100), bullets: lines(e?.bullets) })),
    education: list(c.education).slice(0, 15).map((e) => ({ degree: text(e?.degree, 300), school: text(e?.school, 300), year: text(e?.year, 60) })),
    skills: lines(c.skills, 200), links: lines(c.links, 300),
    projects: list(c.projects).slice(0, 25).map((p) => ({ name: text(p?.name, 200), tech: text(p?.tech, 300), bullets: lines(p?.bullets) })),
    certifications: lines(c.certifications, 300),
  };
}

export function phoneFrom(v: unknown): string | null {
  const t = text(v, 40);
  const digits = t.replace(/\D/g, "").length;
  return /^[+\d\s().-]+$/.test(t) && digits >= 10 && digits <= 15 ? t : null;
}

export function linkFrom(v: unknown): string | null {
  const t = text(v, 300).replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, "");
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s<>"]*)?$/i.test(t) ? t : null;
}

export const ANSWER_PROMPT = `You add a candidate's own answer to one line of their resume. For each item you get the line, the question they were asked and what they answered.

- Rewrite the line so it includes the fact in the answer. Keep everything else in the line the same.
- Use the number exactly as given. "around 50" stays "around 50", not "50+" or "over 50".
- Add nothing the answer doesn't say: no benefit, scale or praise.
- One line, plain English, at most 35 words. No square brackets.
- If the answer has no usable fact ("don't know", "many"), or doesn't fit the question, return an empty string.

EXAMPLE
Line: "Developed an attendance app in React" / Question: "How many people used it?" / Answer: "300 students"
-> "Developed an attendance app in React, used by 300 students"`;

/** Puts the rewritten lines in. A line that says more than the old line and the answer is not used. */
export function applyAnswers(c: FixedResume, items: { bullet: string; answer: string }[], lines: unknown): { content: FixedResume; unused: string[] } {
  const given = Array.isArray(lines) && lines.length === items.length ? lines : [];
  const next = new Map<string, string>();
  const unused: string[] = [];
  items.forEach((it, i) => {
    const line = text(given[i], 400);
    const ok = line && line !== it.bullet && !/[[\]]/.test(line) && staysWithResume(line, `${it.bullet}\n${it.answer}`);
    if (ok) next.set(it.bullet, line); else unused.push(it.bullet);
  });
  const swap = (e: FixedResume) => ({ ...e, bullets: list(e.bullets).map((b) => next.get(b) ?? b) });
  return { content: { ...c, experience: list(c.experience).map(swap), projects: list(c.projects).map(swap) }, unused };
}
