// Reads the text of a Word (.docx) resume in the browser: a .docx is a zip with the text in XML.
import { strFromU8, unzipSync } from "fflate";

const MAX_XML = 20 * 1024 * 1024;
const BULLET = "\u2022 ";

/** Lines of one Word XML part, with list items marked so the bullet checks can see them. */
export function wordXmlToText(xml: string): string {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("extract text");
  const lines: string[] = [];
  let line = "";
  const flush = () => {
    const t = line.replace(/[ \t\u00a0]+/g, " ").trim();
    if (t && t !== BULLET.trim()) lines.push(t);
    line = "";
  };
  const walk = (node: Element) => {
    for (const el of Array.from(node.children)) {
      const name = el.nodeName;
      // Word stores a text box twice (new and old format); deleted tracked changes aren't in the resume.
      if (name === "mc:Fallback" || name === "w:del" || name === "w:pPr" || name === "w:rPr") continue;
      if (name === "w:t") line += el.textContent ?? "";
      else if (name === "w:tab") line += " ";
      else if (name === "w:br" || name === "w:cr") flush();
      else if (name === "w:noBreakHyphen") line += "-";
      else if (name === "w:p") {
        flush();
        const props = Array.from(el.children).find((c) => c.nodeName === "w:pPr");
        const isItem = (c: Element) => c.nodeName === "w:numPr" || (c.nodeName === "w:pStyle" && /^List(Bullet|Number)/.test(c.getAttribute("w:val") ?? ""));
        if (props && Array.from(props.children).some(isItem)) line = BULLET;
        walk(el);
        flush();
      } else walk(el);
    }
  };
  walk(doc.documentElement);
  flush();
  return lines.join("\n");
}

export async function extractTextFromDocx(file: File): Promise<string> {
  const parts = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => /^word\/(document|header\d*)\.xml$/.test(f.name) && f.originalSize < MAX_XML,
  });
  const body = parts["word/document.xml"];
  if (!body) throw new Error("extract text");
  // Contact details are often in the page header; the same header can be stored more than once.
  const headers = new Set(Object.keys(parts).filter((n) => n.includes("header")).sort().map((n) => wordXmlToText(strFromU8(parts[n]))));
  return [...headers, wordXmlToText(strFromU8(body))].filter(Boolean).join("\n");
}
