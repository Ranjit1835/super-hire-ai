// Deterministic checks on the extracted resume text. They run before the model, are passed to it as
// ground truth (so it never contradicts a fact it could have miscounted), and are shown to the user
// as a pass/fail checklist. Pure functions, no Deno or browser APIs: imported by the edge function
// and by the frontend tests.

export interface AtsCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

const BULLET_LINE = /^\s*[•●▪◦‣∙·*–-]\s+\S/;
const WEAK_PHRASES = [
  "responsible for", "worked on", "worked with", "helped", "assisted", "involved in",
  "participated in", "duties included", "tasked with",
];
const PERSONAL_DETAILS = [
  /\bdate of birth\b/i, /\bd\.?o\.?b\b/i, /\bmarital status\b/i, /\bfather'?s name\b/i,
  /\bmother'?s name\b/i, /\breligion\b/i, /\bnationality\b/i, /\bgender\s*[:-]/i,
];

function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/** Lines that read like achievement bullets: bullet-marked lines, or (when the PDF lost its
 *  markers) lines of 6+ words that start with a capitalised verb-like word. */
export function bulletLines(text: string): string[] {
  const lines = text.split(/\r?\n/).flatMap(splitInlineBullets).map((l) => l.trim()).filter(Boolean);
  const marked = lines.filter((l) => BULLET_LINE.test(l));
  if (marked.length >= 3) return marked.map((l) => l.replace(/^[•●▪◦‣∙·*–-]\s+/, ""));
  return lines.filter((l) => {
    const n = words(l).length;
    // A run-on line of 60+ words is a paragraph or a whole page that lost its line breaks, not a bullet.
    return n >= 6 && n <= 60 && /^[A-Z][a-z]+(ed|ing|s)?\b/.test(l);
  });
}

/** Text extracted without line breaks keeps the bullets on one line ("… Present - Built X - Led Y").
 *  Split before bullet glyphs always, and before " - " / " – " only when the line has two or more
 *  of them followed by a capitalised word, so a single "2022 - Present" range stays whole. */
function splitInlineBullets(line: string): string[] {
  let parts = line.split(/\s+(?=[•●▪◦‣∙·]\s*\S)/);
  parts = parts.flatMap((p) => {
    const dashes = p.match(/\s[–-]\s+(?=[A-Z])/g) || [];
    return dashes.length >= 2 ? p.split(/\s+(?=[–-]\s+[A-Z])/) : [p];
  });
  return parts;
}

export function runAtsChecks(text: string): AtsCheck[] {
  const lower = text.toLowerCase();
  const wc = words(text).length;
  const checks: AtsCheck[] = [];

  const email = /[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
  // "2023 - 2025" has the shape of a phone number, so years come out first and 10 digits are needed.
  const phone = (text.replace(/\b(?:19|20)\d{2}\b(?=\s*[-–—])|(?<=[-–—]\s*)\b(?:19|20)\d{2}\b/g, " ").match(/\+?\d[\d\s().-]{8,}\d/g) ?? [])
    .some((m) => m.replace(/\D/g, "").length >= 10);
  checks.push({
    id: "contact",
    label: "Email and phone number",
    passed: email && phone,
    detail: email && phone ? "Both found." : `Missing: ${[!email && "email", !phone && "phone"].filter(Boolean).join(" and ")}.`,
  });

  const link = /linkedin\.com\/|github\.com\/|https?:\/\//i.test(text);
  checks.push({
    id: "links",
    label: "LinkedIn or portfolio link",
    passed: link,
    detail: link ? "Found." : "No LinkedIn, GitHub or portfolio URL in the text.",
  });

  const hasExp = /\b(experience|employment|work history|internships?|projects)\b/i.test(text);
  const hasEdu = /\beducation\b|\bacademic/i.test(text);
  const hasSkills = /\b(skills|technical skills|core competencies|tech stack)\b/i.test(text);
  const missing = [!hasExp && "Experience/Projects", !hasEdu && "Education", !hasSkills && "Skills"].filter(Boolean);
  checks.push({
    id: "sections",
    label: "Standard section headings",
    passed: missing.length === 0,
    detail: missing.length === 0 ? "Experience, Education and Skills headings found." : `ATS may not find: ${missing.join(", ")}.`,
  });

  checks.push({
    id: "length",
    label: "Length (1–2 pages)",
    passed: wc >= 250 && wc <= 1100,
    detail: wc < 250 ? `${wc} words: too thin to rank for most roles.` : wc > 1100 ? `${wc} words: likely over 2 pages.` : `${wc} words.`,
  });

  const bullets = bulletLines(text);
  const withNumbers = bullets.filter((b) => /\d/.test(b)).length;
  const share = bullets.length ? Math.round((withNumbers / bullets.length) * 100) : 0;
  checks.push({
    id: "metrics",
    label: "Bullets with numbers",
    passed: bullets.length > 0 && share >= 40,
    detail: bullets.length ? `${withNumbers} of ${bullets.length} bullets (${share}%) have a number. Aim for 40%+.` : "No bullet points detected.",
  });

  const weakHits = WEAK_PHRASES.reduce((n, p) => n + (lower.split(p).length - 1), 0);
  checks.push({
    id: "weak-phrases",
    label: "No weak phrases",
    passed: weakHits === 0,
    detail: weakHits === 0 ? "None found." : `${weakHits} × phrases like "responsible for" / "worked on".`,
  });

  const pronouns = (text.match(/\b(I|me|my|myself)\b/g) || []).length;
  checks.push({
    id: "pronouns",
    label: "No first-person pronouns",
    passed: pronouns <= 1,
    detail: pronouns <= 1 ? "Clean." : `${pronouns} uses of I/me/my.`,
  });

  const personal = PERSONAL_DETAILS.some((r) => r.test(text));
  checks.push({
    id: "personal",
    label: "No personal details (DOB, marital status…)",
    passed: !personal,
    detail: personal ? "Found. Recruiters in the US, UK, EU and Gulf expect these removed." : "None found.",
  });

  const dates = (text.match(/\b(19|20)\d{2}\b/g) || []).length;
  checks.push({
    id: "dates",
    label: "Dates on roles and education",
    passed: dates >= 2,
    detail: dates >= 2 ? "Found." : "Few or no years: ATS can't compute your experience.",
  });

  const garbled = /\(cid:\d+\)|\uFFFD/.test(text) || (text.match(/[^\t\n\r -~\u00A0-\u024F•●▪◦‣∙·\u2013\u2014\u2018\u2019\u201C\u201D₹€£]/g) || []).length > wc * 0.05;
  checks.push({
    id: "parse",
    label: "Text extracts cleanly",
    passed: !garbled,
    detail: garbled ? "Some characters didn't extract. Icons, tables or columns may be breaking ATS parsing." : "Clean extraction.",
  });

  return checks;
}

/** Lowercase, straighten quotes, collapse whitespace and bullet marks, so a model quote can be
 *  matched against the extracted text even when spacing or quote style differs. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[•●▪◦‣∙·]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when `quote` appears in the resume. Allows an ellipsis-free quote that the model trimmed. */
export function quoteInResume(quote: string | undefined | null, resumeText: string): boolean {
  if (!quote) return false;
  const q = normalizeForMatch(quote).replace(/^"|"$/g, "").replace(/\.$/, "");
  if (q.length < 8) return false;
  return normalizeForMatch(resumeText).includes(q);
}

/** Drop "missing" keywords the resume already contains (the model sometimes lists them). */
export function filterMissingKeywords(keywords: unknown, resumeText: string): string[] {
  if (!Array.isArray(keywords)) return [];
  const hay = normalizeForMatch(resumeText);
  const seen = new Set<string>();
  return keywords
    .filter((k): k is string => typeof k === "string" && k.trim().length > 1)
    .filter((k) => !hay.includes(normalizeForMatch(k)))
    .filter((k) => {
      const key = k.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}
