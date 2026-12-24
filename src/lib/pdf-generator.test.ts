// @vitest-environment node
// A bought fix must carry the projects, links and certifications, and no text may run off the page.
import { describe, it, expect } from "vitest";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { generateLetterPdf, generateResumePdf, type TemplateType } from "./pdf-generator";

const standardFontDataUrl = pathToFileURL(resolve("node_modules/pdfjs-dist/standard_fonts")).href + "/";
const long = "Rebuilt the monthly billing service in Java and Spring Boot so that support staff could correct invoices without a developer, which cut open billing tickets by a third";
const content = {
  name: "Asha Rao", email: "asha.rao.developer@example.com", phone: "+91 90000 00000", summary: long,
  links: ["linkedin.com/in/asha-rao-java-developer", "github.com/asha-rao-java", "https://asha-rao-portfolio.example.com"],
  experience: [{ title: "Developer", company: "Acme", duration: "2023 - 2025", bullets: [long, long, long] }],
  projects: [{ name: "Shop app", tech: "React, Node", bullets: [long] }, { name: "Chat app", bullets: ["Sent messages live"] }],
  education: [{ degree: "B.Tech", school: "JNTU", year: "2023" }], skills: ["Java", "SQL"], certifications: ["AWS Cloud Practitioner, 2024"],
};

describe.each<TemplateType>(["classic", "modern", "executive", "minimal", "impact"])("%s", (template) => {
  it("keeps every section inside the page", async () => {
    const doc = await pdfjs.getDocument({ data: await generateResumePdf(content, template), standardFontDataUrl, disableFontFace: true, verbosity: 0 }).promise;
    let text = "";
    for (let p = 1; p <= doc.numPages; p++) {
      for (const item of (await (await doc.getPage(p)).getTextContent()).items as { str: string; width: number; transform: number[] }[]) {
        text += item.str + " ";
        expect(item.transform[4] + item.width, item.str).toBeLessThanOrEqual(563);
        expect(item.transform[5], item.str).toBeGreaterThan(20);
      }
    }
    for (const t of ["linkedin.com/in/asha-rao", "github.com/asha", "portfolio", "Shop app", "React, Node", "Chat app", "AWS Cloud Practitioner"]) expect(text).toContain(t);
    expect(text).toMatch(/projects/i);
    expect(text).toMatch(/certifications/i);
  });
});

it("a long cover letter wraps and stays on the page", async () => {
  const text = `Dear Acme hiring team,\n\n${`${long}. `.repeat(3)}\n\n${`${long}. `.repeat(12)}\n\nKind regards,\nAsha Rao`;
  const doc = await pdfjs.getDocument({ data: await generateLetterPdf({ name: "Asha Rao", contact: "asha@example.com  |  +91 90000 00000" }, text), standardFontDataUrl, disableFontFace: true, verbosity: 0 }).promise;
  let all = "";
  for (let p = 1; p <= doc.numPages; p++) for (const item of (await (await doc.getPage(p)).getTextContent()).items as { str: string; width: number; transform: number[] }[]) {
    all += item.str + "|";
    expect(item.transform[4] + item.width, item.str).toBeLessThanOrEqual(549);
    expect(item.transform[5]).toBeGreaterThan(30);
  }
  expect(all).toMatch(/Kind regards,\|+Asha Rao/);
});
