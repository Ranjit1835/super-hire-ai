import { describe, it, expect } from "vitest";
import { strToU8, zipSync } from "fflate";
import { letterDocx, resumeDocx } from "./docx-write";
import { extractTextFromDocx } from "./docx-read";
import { resumeFileProblem, uploadName } from "./resume-file";

const file = (name: string, bytes: Uint8Array | string = "x") => {
  const f = new File([bytes as BlobPart], name);
  // jsdom's File has no arrayBuffer().
  Object.defineProperty(f, "arrayBuffer", { value: async () => (typeof bytes === "string" ? strToU8(bytes) : bytes).slice().buffer });
  return f;
};
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"';

describe("resume files", () => {
  it("takes PDF and Word, and explains old Word files", () => {
    expect(resumeFileProblem(file("cv.PDF"))).toBeNull();
    expect(resumeFileProblem(file("cv.docx"))).toBeNull();
    expect(resumeFileProblem(file("cv.doc"))?.message).toMatch(/Save As/);
    expect(resumeFileProblem(file("cv.png"))?.title).toMatch(/PDF or Word/);
  });

  it("sends a name the server accepts whatever the file is called", () => {
    const server = /^[\w\s.\-()]+\.(pdf|docx)$/i;
    for (const n of ["Résumé, final & new.pdf", "రంజిత్.docx", "cv (2).PDF", "a'b.docx"]) expect(uploadName(file(n))).toMatch(server);
    expect(uploadName(file("Résumé, final.pdf"))).toBe("Resume final.pdf");
    expect(uploadName(file("రంజిత్.docx"))).toBe("resume.docx");
  });

  it("reads back everything the Word download writes, in order", async () => {
    const text = await extractTextFromDocx(file("r.docx", resumeDocx({
      name: "Asha <Rao>", email: "a@x.in", phone: "+91 90000 00000", summary: "Java developer & tester.", links: ["linkedin.com/in/asha"],
      experience: [{ title: "Developer", company: "Acme", duration: "2023 - 2025", bullets: ["Built \u20b95 lakh billing API"] }],
      projects: [{ name: "Shop app", tech: "React, Node", bullets: ["Added search"] }],
      education: [{ degree: "B.Tech", school: "JNTU", year: "2023" }], skills: ["Java", "SQL"], certifications: ["AWS Cloud Practitioner"],
    })));
    const order = ["Asha <Rao>", "linkedin.com/in/asha", "Java developer & tester.", "Developer 2023 - 2025", "\u2022 Built \u20b95 lakh billing API", "Projects", "Shop app", "Skills", "Java, SQL", "B.Tech", "Certifications", "AWS Cloud"];
    const at = order.map((t) => text.indexOf(t));
    expect(at).not.toContain(-1);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("a cover letter keeps its paragraphs and line breaks", async () => {
    const text = await extractTextFromDocx(file("l.docx", letterDocx({ name: "Asha", contact: "a@x.in" }, "Dear A & B hiring team,\n\nI build APIs.\n\nKind regards,\nAsha")));
    expect(text).toBe("Asha\na@x.in\nDear A & B hiring team,\nI build APIs.\nKind regards,\nAsha");
  });

  it("reads the page header and text boxes once, and skips deleted text", async () => {
    const xml = `<w:document ${W}><w:body><w:p><w:r><mc:AlternateContent><mc:Choice><w:p><w:r><w:t>Boxed</w:t></w:r></w:p></mc:Choice><mc:Fallback><w:p><w:r><w:t>Boxed</w:t></w:r></w:p></mc:Fallback></mc:AlternateContent></w:r><w:del><w:r><w:t>Old</w:t></w:r></w:del><w:r><w:t>New</w:t><w:br/><w:t>line</w:t></w:r></w:p></w:body></w:document>`;
    const head = `<w:hdr ${W}><w:p><w:r><w:t>a@x.in</w:t></w:r></w:p></w:hdr>`;
    const zip = zipSync({ "word/document.xml": strToU8(xml), "word/header1.xml": strToU8(head), "word/header2.xml": strToU8(head) });
    expect(await extractTextFromDocx(file("r.docx", zip))).toBe("a@x.in\nBoxed\nNew\nline");
  });

  it("fails on a file that only claims to be Word", async () => {
    await expect(extractTextFromDocx(file("r.docx", "not a zip"))).rejects.toThrow();
  });
});
