// One place for "a resume someone picked": which files we take, and how to get the text out.
// The PDF and Word readers load only when a file of that kind is picked.

export const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024;
export const RESUME_ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const extension = (name: string) => name.split(".").pop()?.toLowerCase();
export const isDocx = (file: File) => extension(file.name) === "docx";
const isPdf = (file: File) => file.type === "application/pdf" || extension(file.name) === "pdf";

/** Why this file can't be used, or null when it can. */
export function resumeFileProblem(file: File): { title: string; message: string } | null {
  if (!isPdf(file) && !isDocx(file)) {
    return {
      title: "Please upload a PDF or Word file",
      message: extension(file.name) === "doc"
        ? "This is an old Word file (.doc). In Word, use File → Save As → Word Document (.docx) or PDF, then upload that."
        : "Please upload your resume as a PDF or Word (.docx) file.",
    };
  }
  if (file.size === 0) return { title: "This file is empty", message: "Please choose your resume again." };
  if (file.size > MAX_RESUME_FILE_SIZE) {
    return { title: "File too large", message: `The limit is 10 MB and this file is ${(file.size / 1024 / 1024).toFixed(1)} MB. Try exporting it again without images.` };
  }
  return null;
}

/** The name the server accepts: plain letters, digits, spaces and . - ( ), so "Résumé, final.pdf" isn't refused. */
export function uploadName(file: File): string {
  const base = file.name.replace(/\.(pdf|docx)$/i, "").normalize("NFKD").replace(/[^\w\s.\-()]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  return `${base || "resume"}.${isDocx(file) ? "docx" : "pdf"}`;
}

export async function extractResumeText(file: File): Promise<string> {
  if (isDocx(file)) {
    const reader = await load(() => import("./docx-read"));
    return reader.extractTextFromDocx(file);
  }
  const reader = await load(() => import("./pdf-parser"));
  return reader.extractTextFromPdf(file);
}

/** A reader that didn't download is a connection problem, not an unreadable resume. */
async function load<T>(get: () => Promise<T>): Promise<T> {
  try { return await get(); } catch { throw new Error("failed to fetch"); }
}

export async function hashContent(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
