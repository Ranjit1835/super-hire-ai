// The fixed resume as a Word file: one column, real headings and bullets, no tables or text boxes, so
// both an ATS and the candidate can work with it.
import { strToU8, zipSync } from "fflate";
import type { FixedContent } from "@/components/fix-resume/ResumePreview";

export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

const esc = (s: string) => s
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
  .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const run = (text: string, bold = false) => `<w:r>${bold ? "<w:rPr><w:b/></w:rPr>" : ""}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
const para = (inner: string, style?: string) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ""}${inner}</w:p>`;
const bullet = (text: string) => para(run(text), "ListBullet");

/** Bold title with the date at the right edge. */
const titled = (title: string, right?: string) =>
  `<w:p><w:pPr><w:keepNext/><w:tabs><w:tab w:val="right" w:pos="9720"/></w:tabs><w:spacing w:before="100" w:after="0"/></w:pPr>${run(title, true)}${right ? `<w:r><w:tab/></w:r>${run(right)}` : ""}</w:p>`;

/** A cover letter: blank lines separate paragraphs, single line breaks stay inside one. */
export function letterDocx(sender: { name: string; contact: string }, text: string): Uint8Array {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return pack([
    para(run(sender.name), "Title"),
    para(run(sender.contact), "Contact"),
    ...paragraphs.map((p) => `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr>${p.split("\n").map((l, i) => (i ? `<w:r><w:br/></w:r>` : "") + run(l)).join("")}</w:p>`),
  ]);
}

export function resumeDocx(c: FixedContent): Uint8Array {
  const out: string[] = [para(run(c.name), "Title"), para(run([c.email, c.phone, ...(c.links ?? [])].filter(Boolean).join("  |  ")), "Contact")];
  const section = (title: string, body: string[]) => { if (body.length) out.push(para(run(title), "Heading1"), ...body); };
  section("Summary", c.summary ? [para(run(c.summary))] : []);
  section("Experience", c.experience.flatMap((e) => [titled(e.title, e.duration), ...(e.company ? [para(run(e.company))] : []), ...e.bullets.map(bullet)]));
  section("Projects", (c.projects ?? []).flatMap((p) => [titled(p.name), ...(p.tech ? [para(run(p.tech))] : []), ...p.bullets.map(bullet)]));
  section("Skills", c.skills.length ? [para(run(c.skills.join(", ")))] : []);
  section("Education", c.education.flatMap((e) => [titled(e.degree, e.year), ...(e.school ? [para(run(e.school))] : [])]));
  section("Certifications", (c.certifications ?? []).map(bullet));
  return pack(out);
}

function pack(out: string[]): Uint8Array {
  const document = `${HEAD}<w:document ${W}><w:body>${out.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="900" w:right="1080" w:bottom="900" w:left="1080" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const style = (id: string, name: string, pPr: string, rPr = "") =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr>${pPr}</w:pPr><w:rPr>${rPr}</w:rPr></w:style>`;
  const styles = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault></w:docDefaults>` +
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="0" w:after="40" w:line="259" w:lineRule="auto"/></w:pPr></w:style>` +
    style("Title", "Title", '<w:spacing w:before="0" w:after="20"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="34"/><w:szCs w:val="34"/>') +
    style("Contact", "Contact", '<w:spacing w:after="80"/><w:jc w:val="center"/>', '<w:sz w:val="19"/><w:szCs w:val="19"/>') +
    style("Heading1", "heading 1", '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="444444"/></w:pBdr><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="24"/><w:szCs w:val="24"/>') +
    style("ListBullet", "List Bullet", '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>') +
    `</w:styles>`;
  const numbering = `${HEAD}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="\u2022"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="220"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
  const P = "application/vnd.openxmlformats-officedocument.wordprocessingml";
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const RELS = "http://schemas.openxmlformats.org/package/2006/relationships";
  return zipSync({
    "[Content_Types].xml": strToU8(`${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${P}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${P}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${P}.numbering+xml"/></Types>`),
    "_rels/.rels": strToU8(`${HEAD}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`),
    "word/_rels/document.xml.rels": strToU8(`${HEAD}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/numbering" Target="numbering.xml"/></Relationships>`),
    "word/document.xml": strToU8(document),
    "word/styles.xml": strToU8(styles),
    "word/numbering.xml": strToU8(numbering),
  });
}
