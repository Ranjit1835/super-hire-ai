// What the paid Resume Fix asks the model to write, and a check on what comes back. The buyer has to
// defend every line in an interview, so a clearer line is worth more than a bigger one.
import { NO_INVENTED_METRICS_RULE } from "./resume-honesty.ts";

export const FIX_PROMPT = `You rewrite resumes. You get a resume and a review of it. Write a clearer version that an applicant tracking system can read and a recruiter understands in seconds. The candidate will be asked about every line in an interview, so each line must describe the same work, at the same level, as the original.

HOW TO WRITE
1. BULLETS: start with a specific verb, say what they did, then the result the resume gives. Use the verb that is accurate: built, wrote, tested, fixed, maintained, designed, supported, analysed. When the resume says "worked on" or "helped with", choose a plain verb for that work, such as "Developed" or "Supported". Use led, architected, owned, designed or managed only when the resume says they did that.
2. RESULTS: put real numbers near the front. When a bullet has no number, you may add one [placeholder] for the size of the work, such as "[number of] API endpoints". Add a placeholder for an improvement only when the resume already says something improved. Leave a bullet without a placeholder rather than add a benefit the resume doesn't mention.
3. KEYWORDS: use the exact terms recruiters search for when the resume shows the candidate did that work. Leave out every suggested keyword the resume doesn't support.
4. SUMMARY: 2 or 3 sentences: role, years of experience if the resume gives them, main skills, strongest real fact.
5. SECTIONS: experience holds jobs and internships only. Personal, academic and portfolio projects go in projects.

RULES
- Lose nothing: every job, project, certification, degree and profile link in the resume must appear in the result.
- Add nothing: no adjective or claim about scale, speed, quality or success that the resume doesn't state. Not "high-throughput", "scalable", "enterprise", "optimized", "reliable" or "across the organisation" unless the resume says so.
- Copy numbers exactly. 300 stays 300, not "300+" or "over 300".
- Skills lists only skills named somewhere in the resume.
- Plain English. Never write: results-driven, proven track record, passionate, dynamic, leveraging, spearheaded, orchestrated, seamless, cutting-edge, value proposition.
- links: copy LinkedIn, GitHub and portfolio URLs exactly as written in the resume. If it shows no URL, leave links empty.

EXAMPLE
Resume: "Worked on REST APIs in Java for the billing team"
Good: "Developed REST APIs in Java for the billing team"
Bad: "Architected high-throughput REST APIs in Java, improving billing efficiency by [X%]" (claims a role, a scale and a result the resume doesn't have)
${NO_INVENTED_METRICS_RULE}`;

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
