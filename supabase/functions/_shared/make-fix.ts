// Writes the fixed resume. The paid fix and the preview on the free report both come from here, so a buyer
// gets the resume they saw. Code compares the result with the original and asks once more if it lost anything.
import { aiToolCall } from "./ai.ts";
import { FIX_PROMPT, keepRealNumbers, withoutBlanks } from "./fix-prompt.ts";
import { compareChecks } from "./fixed-text.ts";
import { type JobMatch, targetJobPrompt } from "./job-match.ts";
import { bulletLines, normalizeForMatch } from "./resume-checks.ts";

// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FixedResume = Record<string, any>;

const FIX_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    email: { type: "string" },
    phone: { type: "string" },
    summary: { type: "string" },
    experience: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          company: { type: "string" },
          duration: { type: "string" },
          bullets: { type: "array", items: { type: "string" } },
        },
        required: ["title", "company", "duration", "bullets"],
      },
    },
    education: {
      type: "array",
      items: {
        type: "object",
        properties: {
          degree: { type: "string" },
          school: { type: "string" },
          year: { type: "string" },
        },
        required: ["degree", "school", "year"],
      },
    },
    skills: { type: "array", items: { type: "string" } },
    links: { type: "array", items: { type: "string" }, description: "Profile URLs written in the resume" },
    projects: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          tech: { type: "string", description: "Tools used, comma separated, or empty" },
          bullets: { type: "array", items: { type: "string" } },
        },
        required: ["name", "tech", "bullets"],
      },
    },
    certifications: { type: "array", items: { type: "string" }, description: "Name, issuer and year as in the resume" },
    questions: {
      type: "array",
      description: "Up to 3 questions to the candidate, for the bullets that would gain most from a real number",
      items: {
        type: "object",
        properties: {
          bullet: { type: "string", description: "One of your bullets that has no number, copied exactly" },
          ask: { type: "string", description: "A short, simple question they can answer with a number they'd remember, e.g. 'How many people used this app?'" },
        },
        required: ["bullet", "ask"],
      },
    },
  },
  required: ["name", "email", "summary", "experience", "education", "skills", "links", "projects", "certifications", "questions"],
};

const list = (v: unknown) => (Array.isArray(v) ? v : []);

/** What the original had and the fix lost, in words the model can act on. Empty when nothing was lost. */
export function whatWasLost(resumeText: string, fixed: FixedResume): string[] {
  const lost = compareChecks(resumeText, fixed).filter((c) => c.before && !c.passed).map((c) => `${c.label}: ${c.detail}`);
  const original = bulletLines(resumeText).filter((b) => b.split(/\s+/).length >= 5).length;
  const kept = [...list(fixed.experience), ...list(fixed.projects)].reduce((n, e) => n + list(e?.bullets).length, 0);
  // Skill and certificate lines can look like bullets too, so only a clear drop counts.
  if (original >= 4 && kept < original * 0.6) lost.push(`Bullets: the original has about ${original}, your version has ${kept}.`);
  return lost;
}

export async function makeFix(resumeText: string, analysis: unknown, match: JobMatch | null): Promise<FixedResume> {
  const request = `Original Resume:\n${resumeText}\n\nAnalysis Feedback:\n${JSON.stringify(analysis ?? {}, null, 2)}\n\nGenerate an improved version.${targetJobPrompt(match)}`;
  const write = async (extra = ""): Promise<FixedResume> => {
    const raw = await aiToolCall({
      system: FIX_PROMPT,
      messages: [{ role: "user", content: request + extra }],
      toolName: "submit_fixed_resume",
      toolDescription: "Submit the improved resume content",
      temperature: 0.2,
      parameters: FIX_SCHEMA,
    });
    const fixed: FixedResume = withoutBlanks(keepRealNumbers(raw, resumeText), resumeText);
    // A profile URL is only kept if the resume really has it.
    const resumeNorm = normalizeForMatch(resumeText).replace(/\s+/g, "");
    fixed.links = list(fixed.links)
      .filter((l): l is string => typeof l === "string" && l.includes("."))
      .filter((l) => resumeNorm.includes(normalizeForMatch(l).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")));
    if (match?.jobTitle) fixed.targetJob = match.jobTitle;
    return fixed;
  };

  const first = await write();
  const lost = whatWasLost(resumeText, first);
  if (!lost.length) return first;
  try {
    const second = await write(`\n\nYour last version lost things the original resume has:\n- ${lost.join("\n- ")}\nWrite it again and keep every fact and bullet from the original. Don't add filler to make it longer.`);
    return whatWasLost(resumeText, second).length < lost.length ? second : first;
  } catch (e) {
    console.error("second fix attempt failed:", e);
    return first;
  }
}

/** The part shown before payment: the summary and the first job (or project). The rest is only counted. */
export function previewOf(fixed: FixedResume) {
  const jobs = list(fixed.experience), projects = list(fixed.projects);
  const job = jobs[0], project = job ? null : projects[0];
  const first = job ?? project;
  return {
    name: String(fixed.name ?? ""),
    summary: String(fixed.summary ?? ""),
    first: first
      ? { title: String((job ? job.title : project.name) ?? ""), detail: [job ? job.company : project.tech, job?.duration].filter(Boolean).join(", "), bullets: list(first.bullets).map(String) }
      : null,
    more: {
      jobs: Math.max(0, jobs.length - 1),
      projects: projects.length - (project ? 1 : 0),
      education: list(fixed.education).length,
      skills: list(fixed.skills).length,
      certifications: list(fixed.certifications).length,
    },
  };
}
