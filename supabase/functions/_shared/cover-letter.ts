// The cover letter that comes with a paid Resume Fix. Same promise as the fix: only what the resume says.
import { keepRealNumbers, staysWithResume, withoutBlanks } from "./fix-prompt.ts";

export const LETTERS_PER_RESUME = 5;

export const COVER_LETTER_PROMPT = `You write a cover letter for a job applicant. You get their resume and details of the job. They will send it under their own name and be asked about it in an interview.

- 3 short paragraphs, 130 to 200 words in total.
- Paragraph 1: the role they are applying for and the most relevant thing they have done.
- Paragraph 2: one or two pieces of real work from the resume that match what the job asks for, with the resume's own numbers.
- Paragraph 3: one sentence on when or how to talk next. No flattery.
- Write in the first person, in plain English a busy manager can read quickly.
- Say only what the resume says about the applicant: same work, same level, same numbers. Never claim a tool, skill, result or number that is only in the job post.
- If the job asks for something the resume doesn't show, leave it out. Don't apologise for it.
- If the resume says "helped with" or "assisted", say "I helped with" that work. Don't say you built, wrote, created or maintain it.
- Don't call any work your main, core or primary responsibility, and don't add "successfully", "actively" or "maintain", unless the resume says so.
- Say each fact once. Don't repeat paragraph 1 in paragraph 2, and don't list the skills section.
- Use the company name only as given. Don't describe the company or praise it unless the job post states the fact.
- No greeting and no sign-off; they are added separately.
- No square brackets or blanks to fill in. Don't write: excited, thrilled, passionate, perfect fit, proven track record, I am writing to, dynamic, leverage.`;

export interface Letter { company: string; jobTitle: string; paragraphs: string[] }

export const cleanLine = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[[\]<>{}\s]+/g, " ").trim().slice(0, max) : "";

/** Sentences that name something neither the resume, the job title nor the company name contains, or a
 *  number the resume doesn't have. A tool that is only in the job post counts: the applicant hasn't used it. */
export function unsupported(paragraphs: string[], resumeText: string, known: string): string[] {
  return paragraphs.flatMap((p) => p.split(/(?<=[.!?])\s+/)).filter((s) => !staysWithResume(s, `${resumeText}\n${known}`));
}

export function finishParagraphs(raw: unknown, resumeText: string): string[] {
  const list = (Array.isArray(raw) ? raw : []).filter((p): p is string => typeof p === "string" && !!p.trim());
  return keepRealNumbers(withoutBlanks(list.map((p) => p.trim()), resumeText), resumeText);
}

export function dropSentences(paragraphs: string[], bad: string[]): string[] {
  return paragraphs.map((p) => p.split(/(?<=[.!?])\s+/).filter((s) => !bad.includes(s)).join(" ")).filter(Boolean);
}
