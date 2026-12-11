// Pure helper, kept apart from pdf-parser.ts so tests can import it without loading pdf.js.

export interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
  transform?: number[];
}

/** Rebuild the page's lines from pdf.js text items. Joining every item with a space turned a
 *  whole page into one line, so the bullet checks saw a single "bullet" and the model quoted
 *  several bullets as one. A new line starts where pdf.js marks an end of line or where the
 *  baseline (transform[5]) moves. */
export function itemsToText(items: PdfTextItem[]): string {
  const lines: string[] = [];
  let line = "";
  let lastY: number | undefined;
  const flush = () => {
    const t = line.replace(/\s+/g, " ").trim();
    if (t) lines.push(t);
    line = "";
  };
  for (const item of items) {
    if (typeof item.str !== "string") continue; // marked-content items carry no text
    const y = item.transform?.[5];
    if (y !== undefined && lastY !== undefined && Math.abs(y - lastY) > 2) flush();
    if (y !== undefined) lastY = y;
    line += (line && !line.endsWith(" ") && !item.str.startsWith(" ") ? " " : "") + item.str;
    if (item.hasEOL) flush();
  }
  flush();
  return lines.join("\n");
}
