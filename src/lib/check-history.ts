// Remembers past free checks in this browser, so someone who edits their resume and checks it again sees
// how the score moved. Nothing here is sent to us. The email in the resume is kept only as a hash, to tell
// one person's resume from another's on a shared phone.
import { hashContent } from "@/lib/resume-file";

const KEY = "hiresume_checks";
const KEEP_DAYS = 30;
const DAY = 86_400_000;

interface PastCheck { token: string; who: string; file: string; score: number; at: number }

function read(): PastCheck[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return (Array.isArray(list) ? list : []).filter((c) => Date.now() - c?.at < KEEP_DAYS * DAY);
  } catch {
    return [];
  }
}

export async function rememberCheck(token: string, resumeText: string, contentHash: string, score: unknown) {
  const email = resumeText.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0].toLowerCase();
  if (!email || typeof score !== "number") return;
  try {
    const check: PastCheck = { token, who: (await hashContent(email)).slice(0, 16), file: contentHash.slice(0, 16), score, at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify([...read(), check].slice(-20)));
  } catch { /* storage unavailable */ }
}

/** The first and the previous score of earlier versions of this resume, or null on a first check. */
export function earlierScores(token: string): { first: number; previous: number; versions: number } | null {
  const list = read();
  const now = list.find((c) => c.token === token);
  if (!now) return null;
  const files = new Map<string, number>();
  for (const c of list) if (c.who === now.who && c.at < now.at && c.file !== now.file) files.set(c.file, c.score);
  const scores = [...files.values()];
  return scores.length ? { first: scores[0], previous: scores[scores.length - 1], versions: scores.length + 1 } : null;
}
