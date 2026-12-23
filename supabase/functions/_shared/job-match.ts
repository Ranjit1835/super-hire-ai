// Compares a job post with a resume. The model only reads the job post and lists what it asks for; code
// then looks for each term in the resume, so "found" and "missing" are facts, not the model's opinion.
import { normalizeForMatch } from "./resume-checks.ts";

export interface JobTerm { term: string; also?: string[]; required?: boolean }
export interface JobMatch {
  jobTitle: string;
  score: number;
  found: string[];
  missing: string[];
  niceToHave: string[];
}

export const MAX_JOB_TEXT = 12000;
export const MIN_JOB_TEXT = 150;
export const MATCHES_PER_RESUME = 5;

/** Whole-term search, so "Java" isn't found inside "JavaScript" or "C" inside "C++". */
export function termInResume(term: string, normalizedResume: string): boolean {
  const t = normalizeForMatch(term);
  if (!t) return false;
  const pattern = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]*");
  return new RegExp(`(?<![a-z0-9])${pattern}(?:s|es)?(?![a-z0-9+#])`).test(normalizedResume);
}

const BACHELOR = /bachelor|\bb\.?\s?tech\b|\bb\.\s?e\b|\bb\.?\s?sc\b|\bb\.\s?s\b|\bbs in\b|\bbca\b|\bbba\b|\bb\.?\s?com\b/;
const MASTER = /\bmaster'?s?\b|\bm\.?\s?tech\b|\bm\.\s?e\b|\bm\.?\s?sc\b|\bm\.\s?s\b|\bms in\b|\bmca\b|\bmba\b/;
const COMPUTING = /computer|\bcse\b|\bit\b|information technology|software/;

/** A degree is written many ways ("B.Tech, CSE" is a bachelor's in computer science). Null when the term isn't a degree. */
function degreeInResume(term: string, resume: string): boolean | null {
  const t = normalizeForMatch(term);
  const higher = /\bmaster'?s?\b.*(degree|\bin\b)|^master'?s$/.test(t);
  if (!higher && !/bachelor|^(degree|undergraduate degree)$/.test(t)) return null;
  if (!(MASTER.test(resume) || (!higher && BACHELOR.test(resume)))) return false;
  const field = t.match(/\b(?:in|of)\s+(.+)$/)?.[1]?.replace(/\b(a |any )?(or )?(related|relevant|similar|equivalent).*$/, "").trim();
  if (!field || /^(any|science|engineering|technology|arts)$/.test(field)) return true;
  return resume.includes(field) || (COMPUTING.test(field) && COMPUTING.test(resume));
}

/** Job posts wrap a skill in filler ("REST API design", "Java programming"); the resume just names it. */
function withoutFiller(term: string): string[] {
  const plain = term.replace(/\s+(programming|experience|skills|knowledge|proficiency)$/i, "");
  const short = plain.replace(/\s+(design|development)$/i, "");
  return [term, plain, ...(short.split(/\s+/).length >= 2 ? [short] : [])];
}

export function scoreJobMatch(jobTitle: unknown, terms: unknown, resumeText: string): JobMatch {
  const resume = normalizeForMatch(resumeText);
  const seen = new Set<string>();
  const list = (Array.isArray(terms) ? terms as JobTerm[] : [])
    .filter((t) => typeof t?.term === "string" && t.term.trim().length > 0 && t.term.length <= 60)
    .filter((t) => { const k = normalizeForMatch(t.term); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 25);
  const found: string[] = [], missing: string[] = [], niceToHave: string[] = [];
  let got = 0, total = 0;
  for (const t of list) {
    const weight = t.required === false ? 1 : 2;
    total += weight;
    const names = [t.term, ...(Array.isArray(t.also) ? t.also.filter((a) => typeof a === "string") : [])];
    if (degreeInResume(t.term, resume) ?? names.flatMap(withoutFiller).some((n) => termInResume(n, resume))) { got += weight; found.push(t.term.trim()); }
    else (t.required === false ? niceToHave : missing).push(t.term.trim());
  }
  return {
    jobTitle: typeof jobTitle === "string" ? jobTitle.trim().slice(0, 100) : "",
    score: total ? Math.round((got / total) * 100) : 0,
    found, missing, niceToHave,
  };
}

/** Added to the Resume Fix prompt when the buyer compared the resume with a job post first. */
export function targetJobPrompt(match: JobMatch | null | undefined): string {
  if (!match?.jobTitle) return "";
  return `\n\nTARGET JOB: ${match.jobTitle}\nAlready in the resume, keep prominent: ${match.found.join(", ") || "none"}\n` +
    `Asked for in the job post but not found in the resume: ${[...match.missing, ...match.niceToHave].join(", ") || "none"}\n` +
    `Aim the summary, skill order and bullets at this job. Use a not-found term ONLY where the resume's own content shows the candidate did that work under another name. Never add a skill, tool or qualification the resume doesn't support.`;
}
