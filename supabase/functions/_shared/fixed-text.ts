// The fixed resume as plain text, in the order its files print it, and the same code checks the free
// report runs, on the old and the new resume. No model involved, so the comparison can't flatter us.
import { runAtsChecks, type AtsCheck } from "./resume-checks.ts";

// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fixed = Record<string, any>;
const list = (v: unknown) => (Array.isArray(v) ? v : []);

export function fixedResumeText(c: Fixed): string {
  const out: string[] = [c.name, [c.email, c.phone, ...list(c.links)].filter(Boolean).join(" | ")];
  const section = (title: string, lines: string[]) => { if (lines.length) out.push("", title, ...lines); };
  const bullets = (b: unknown) => list(b).map((x) => `• ${x}`);
  section("Summary", c.summary ? [c.summary] : []);
  section("Experience", list(c.experience).flatMap((e) => [[e.title, e.company, e.duration].filter(Boolean).join(", "), ...bullets(e.bullets)]));
  section("Projects", list(c.projects).flatMap((p) => [[p.name, p.tech].filter(Boolean).join(", "), ...bullets(p.bullets)]));
  section("Skills", list(c.skills).length ? [list(c.skills).join(", ")] : []);
  section("Education", list(c.education).map((e) => [e.degree, e.school, e.year].filter(Boolean).join(", ")));
  section("Certifications", bullets(c.certifications));
  return out.filter((l) => l !== undefined && l !== null).join("\n");
}

export interface CheckChange extends AtsCheck { before: boolean }

export function compareChecks(resumeText: string, fixed: Fixed): CheckChange[] {
  const before = new Map(runAtsChecks(resumeText).map((c) => [c.id, c.passed]));
  return runAtsChecks(fixedResumeText(fixed)).map((c) => ({ ...c, before: before.get(c.id) ?? c.passed }));
}
