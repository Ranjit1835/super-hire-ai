// What the paid Resume Fix asks the model to write, and a check on what comes back. The buyer has to
// defend every line in an interview, so a clearer line is worth more than a bigger one.
import { PLACEHOLDER_PATTERN } from "./resume-honesty.ts";

/** For rewrites shown or sold as finished text: the free report's samples and the paid fix. */
export const FINISHED_TEXT_RULE = `
REWRITES ARE FINISHED TEXT:
- A rewrite describes the same work at the same level as the original line. "Worked on" becomes a plain verb such as "Developed", "Tested" or "Supported", not "Architected", "Led" or "Spearheaded".
- Use only numbers, percentages, amounts, team sizes, dates and outcomes that appear in the resume. Never invent, estimate or round up a figure, and never add a scale, quality or benefit the resume doesn't state.
- Never write a blank to fill in: no square brackets, no "[X%]", no "[number of]", no "XX". When the resume has no number, write the line well without one.
- When a number would help, say so in fixRecommendation in plain words and name what to count, for example "Add how many stores use these reports."
- Do not invent employers, roles, projects, tools, certifications, awards or results.`;

export const FIX_PROMPT = `You rewrite resumes. You get a resume and a review of it. Write a clearer version that an applicant tracking system can read and a recruiter understands in seconds. The candidate will be asked about every line in an interview, so each line must describe the same work, at the same level, as the original.

HOW TO WRITE
1. BULLETS: start with a specific verb, say what they did, then the result the resume gives. Use the verb that is accurate: built, wrote, tested, fixed, maintained, designed, supported, analysed. "Worked on" becomes a plain verb for that work, such as "Developed". "Helped with", "assisted" and "part of a team" mean shared work: write "Supported" or "Contributed to", never "Created", "Built", "Wrote" or "Developed", in the bullets and in the summary. Use led, architected, owned, designed or managed only when the resume says they did that.
2. RESULTS: put real numbers near the front. When a bullet has no number, write it well without one: say what was built, with what, and for whom.
3. KEYWORDS: use the exact terms recruiters search for when the resume shows the candidate did that work. Leave out every suggested keyword the resume doesn't support.
4. SUMMARY: 2 or 3 sentences: role, years of experience if the resume gives them, main skills, strongest real fact.
5. SECTIONS: experience holds jobs and internships only. Personal, academic and portfolio projects go in projects.

RULES
- Lose nothing: every job, project, certification, degree and profile link in the resume must appear in the result.
- Keep every bullet: write one bullet for each bullet in the original, in the same job or project. Don't merge or drop any, unless two say the same thing or one says nothing about the work.
- tech lists only the tools the resume names for that project, not the skills section.
- Add nothing: no adjective or claim about scale, speed, quality or success that the resume doesn't state. Not "high-throughput", "scalable", "enterprise", "optimized", "reliable" or "across the organisation" unless the resume says so.
- The result is sent to employers as it is, so it must be finished. Never write a blank to fill in: no square brackets, no "[X%]", no "[number of]", no "XX". The review may contain such blanks; never copy them.
- Use only numbers, percentages, amounts, team sizes, dates and outcomes that appear in the resume. Never invent, estimate or round up a figure.
- Do not invent employers, roles, projects, tools, certifications, awards or results.
- Copy numbers exactly. 300 stays 300, not "300+" or "over 300".
- Skills lists only skills named somewhere in the resume.
- Plain English. Never write: results-driven, proven track record, passionate, dynamic, leveraging, spearheaded, orchestrated, seamless, cutting-edge, value proposition.
- links: copy LinkedIn, GitHub and portfolio URLs exactly as written in the resume. If it shows no URL, leave links empty.

EXAMPLE
Resume: "Worked on REST APIs in Java for the billing team"
Good: "Developed REST APIs in Java for the billing team"
Bad: "Architected high-throughput REST APIs in Java, improving billing efficiency by 40%" (claims a role, a scale and a result the resume doesn't have)
Resume: "Helped with SQL reports used by 12 stores"
Good: "Supported SQL reports used by 12 stores"
Bad: "Created SQL reports used by 12 stores" (claims the whole work)`;

/** The free report's sample rewrites. Same standard as the paid fix, line by line. */
export const REWRITE_PROMPT = `You rewrite single lines from a resume. You get the whole resume and a numbered list of its lines. The candidate will be asked about each rewrite in an interview, so it must say only what the resume says.

- Rewrite each numbered line as finished text: an accurate verb, then what they did, with what and for whom, taken from the line and the job or project it sits under.
- summary: 2 or 3 sentences: role, years of experience if the resume gives them, main skills, strongest real fact.
- bullets: 3 to 5 other bullets from the resume, rewritten the same way.
- Keep what each number counts. "SQL reports used by 12 stores" is 12 stores, not 12 reports.
- Name only tools, versions, products and methods that are written in the resume. If the resume says "testing", don't name a testing tool or a kind of test.
- Add no purpose, benefit, scale or quality the resume doesn't state. Not "to support transactions", "automated", "optimized", "full-stack", "enterprise" or "custom" unless the resume says so.
- "Worked on" becomes a plain verb such as "Developed"; "helped with" becomes "Supported". Never raise the candidate's role.
- No square brackets or blanks. No clichés such as "proven track record" or "results-driven".
- If a line is already clear or the resume gives nothing to improve it with, return an empty string for it.

EXAMPLES
"Worked on REST APIs in Java and Spring Boot for the billing team" -> "Developed REST APIs in Java and Spring Boot for the billing team"
"Responsible for SQL reports used by 12 stores" -> "Wrote SQL reports used by 12 stores"
"Helped with testing before releases" -> "Supported testing before each release"`;

/** False when a rewrite names a number or a proper name (tool, version, company) the resume never mentions. */
export function staysWithResume(text: string, resumeText: string): boolean {
  const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");
  const resume = squash(resumeText);
  const numbers = new Set(resumeText.match(/\d+(?:[.,]\d+)*/g) ?? []);
  if ((text.match(/\d+(?:[.,]\d+)*/g) ?? []).some((n) => !numbers.has(n))) return false;
  return text.split(/(?<=[.!?])\s+/).every((sentence) =>
    sentence.split(/[\s/,;:()]+/).filter(Boolean).every((word, i) => {
      const w = word.replace(/^[^\w+#]+|[^\w+#]+$/g, "");
      // A capital after the first letter (JUnit, APIs) marks a name anywhere; a leading one only mid-sentence.
      const isName = /^.+[A-Z]/.test(w) || (i > 0 && /^[A-Z]/.test(w));
      return !isName || resume.includes(squash(w).replace(/s$/, ""));
    }));
}

const BLANK = PLACEHOLDER_PATTERN.source;

/** The buyer asked for a finished resume: remove any fill-in blank the model still wrote, with the words
 *  that only led up to it ("…, cutting costs by [X%]"). Brackets that are in the resume itself stay. */
export function withoutBlanks<T>(content: T, resumeText: string): T {
  const fix = (s: string) => {
    const blanks = (s.match(PLACEHOLDER_PATTERN) ?? []).filter((b) => !resumeText.includes(b));
    if (!blanks.length) return s;
    const kept: string[] = [];
    let out = s.replace(PLACEHOLDER_PATTERN, (b) => (resumeText.includes(b) ? `⟦${kept.push(b) - 1}⟧` : b));
    out = out
      // A clause that is only about the missing figure. One with a real number in it stays.
      .replace(new RegExp(`,(?: and)? [^,;.\\d]*${BLANK}[^,;.\\d]*(?=[,;.]|$)`, "g"), "")
      .replace(new RegExp(`\\s+(?:by|of|to|from|for|with|over|across|in|at|up to|approximately)\\s+${BLANK}(?:\\s*(?:%|percent))?(?=\\s*(?:[,;.]|$))`, "gi"), "")
      .replace(new RegExp(BLANK, "g"), "")
      .replace(/⟦(\d+)⟧/g, (_, i) => kept[Number(i)])
      .replace(/\s{2,}/g, " ").replace(/\s+([,;.])/g, "$1").trim();
    return out;
  };
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return fix(v);
    if (Array.isArray(v)) return v.map(walk).filter((x) => x !== "");
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(content) as T;
}

/** "300+ users" or "over 300 users" when the resume says 300: put back the number the resume gives. */
export function keepRealNumbers<T>(content: T, resumeText: string): T {
  const resume = resumeText.toLowerCase();
  // The whole number: 2 isn't "in" 20 or 2023.
  const has = (n: string, after = "") => new RegExp(`(?<![\\d.,])${(n + after).replace(/[.+]/g, "\\$&")}(?![\\d+])`).test(resume);
  const fix = (s: string) => s
    .replace(/(\d[\d,.]*\d|\d)\+/g, (all, n) => (has(n) && !has(n, "+") ? n : all))
    .replace(/\b(over|more than)\s+(\d[\d,.]*\d|\d)(?![\d%])/gi, (all, word, n) => (has(n) && !has(n, "+") && !resume.includes(`${word.toLowerCase()} ${n}`) ? n : all));
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return fix(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "phone" || k === "links" ? x : walk(x)]));
    return v;
  };
  return walk(content) as T;
}
