import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont, RGB } from "pdf-lib";
import { sanitizeDeep } from "./pdf-text";
import { downloadBytes } from "./download";

interface ResumeContent {
  name: string;
  email: string;
  phone?: string;
  summary: string;
  experience: { title: string; company: string; duration: string; bullets: string[] }[];
  education: { degree: string; school: string; year: string }[];
  skills: string[];
  links?: string[];
  projects?: { name: string; tech?: string; bullets: string[] }[];
  certifications?: string[];
}

export type TemplateType = "classic" | "modern" | "executive" | "minimal" | "impact";

interface DrawContext {
  doc: PDFDocument;
  page: PDFPage;
  font: PDFFont;
  boldFont: PDFFont;
  y: number;
  margin: number;
  width: number;
}

function wrapText(text: string, maxWidth: number, fontSize: number, font: PDFFont): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(test, fontSize) > maxWidth) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function ensureSpace(ctx: DrawContext, needed: number): DrawContext {
  if (ctx.y < needed) {
    const newPage = ctx.doc.addPage([612, 792]);
    return { ...ctx, page: newPage, y: 750 };
  }
  return ctx;
}

function drawTextLine(ctx: DrawContext, text: string, x: number, size: number, font?: PDFFont, color?: RGB) {
  ctx.page.drawText(text, { x, y: ctx.y, size, font: font || ctx.font, color: color || rgb(0.1, 0.1, 0.1) });
}

function drawWrappedBlock(ctx: DrawContext, text: string, fontSize: number, indent = 0, color?: RGB): DrawContext {
  const lines = wrapText(text, ctx.width - indent, fontSize, ctx.font);
  for (const line of lines) {
    ctx = ensureSpace(ctx, 50);
    drawTextLine(ctx, line, ctx.margin + indent, fontSize, ctx.font, color);
    ctx.y -= fontSize + 4;
  }
  return ctx;
}

/** Email, phone and profile links, wrapped so long links never run off the page. */
function drawContact(ctx: DrawContext, content: ResumeContent, o: { x: number; size: number; color: RGB; sep: string; center?: boolean }) {
  const right = ctx.margin + ctx.width;
  const lines: string[] = [];
  for (const part of [content.email, content.phone, ...(content.links || [])].filter((p): p is string => !!p)) {
    const last = lines[lines.length - 1];
    const joined = last ? `${last}${o.sep}${part}` : part;
    if (last && ctx.font.widthOfTextAtSize(joined, o.size) <= right - o.x) lines[lines.length - 1] = joined;
    else lines.push(part);
  }
  lines.forEach((line, i) => {
    if (i) ctx.y -= o.size + 3;
    drawTextLine(ctx, line, o.center ? (612 - ctx.font.widthOfTextAtSize(line, o.size)) / 2 : o.x, o.size, ctx.font, o.color);
  });
}

interface SectionStyle { heading: (ctx: DrawContext, title: string) => void; title: RGB; body: RGB; size: number }

function drawProjects(ctx: DrawContext, content: ResumeContent, s: SectionStyle): DrawContext {
  if (!content.projects?.length) return ctx;
  ctx = ensureSpace(ctx, 120);
  s.heading(ctx, "Projects");
  for (const p of content.projects) {
    ctx = ensureSpace(ctx, 80);
    for (const line of wrapText(p.name || "", ctx.width, 10, ctx.boldFont)) {
      drawTextLine(ctx, line, ctx.margin, 10, ctx.boldFont, s.title);
      ctx.y -= 13;
    }
    if (p.tech) ctx = drawWrappedBlock(ctx, p.tech, 8.5, 0, s.body);
    for (const b of p.bullets || []) ctx = drawWrappedBlock(ctx, `- ${b}`, s.size, 8, s.body);
    ctx.y -= 6;
  }
  return ctx;
}

function drawCertifications(ctx: DrawContext, content: ResumeContent, s: SectionStyle): DrawContext {
  if (!content.certifications?.length) return ctx;
  ctx.y -= 8;
  ctx = ensureSpace(ctx, 90);
  s.heading(ctx, "Certifications");
  for (const c of content.certifications) ctx = drawWrappedBlock(ctx, `- ${c}`, s.size, 0, s.body);
  return ctx;
}

// ─── TEMPLATE 1: CLASSIC ATS ───────────────────────────────────────────────
function renderClassic(ctx: DrawContext, content: ResumeContent): DrawContext {
  const black = rgb(0.1, 0.1, 0.1);
  const grey = rgb(0.3, 0.3, 0.3);
  const section: SectionStyle = {
    heading: (ctx, title) => {
      ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: grey });
      ctx.y -= 14;
      drawTextLine(ctx, title.toUpperCase(), ctx.margin, 11, ctx.boldFont, black);
      ctx.y -= 16;
    },
    title: black, body: black, size: 9,
  };

  // Name — centered, large
  const nameWidth = ctx.boldFont.widthOfTextAtSize(content.name, 20);
  drawTextLine(ctx, content.name, (612 - nameWidth) / 2, 20, ctx.boldFont, black);
  ctx.y -= 16;

  // Contact — centered
  drawContact(ctx, content, { x: ctx.margin, size: 9, color: grey, sep: "  |  ", center: true });
  ctx.y -= 20;

  // Divider
  ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 1, color: black });
  ctx.y -= 18;

  // Summary
  drawTextLine(ctx, "PROFESSIONAL SUMMARY", ctx.margin, 11, ctx.boldFont, black);
  ctx.y -= 15;
  ctx = drawWrappedBlock(ctx, content.summary, 9);
  ctx.y -= 8;

  // Experience
  if ((content.experience || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: grey });
    ctx.y -= 14;
    drawTextLine(ctx, "PROFESSIONAL EXPERIENCE", ctx.margin, 11, ctx.boldFont, black);
    ctx.y -= 16;
    for (const exp of content.experience) {
      ctx = ensureSpace(ctx, 80);
      drawTextLine(ctx, exp.title || "", ctx.margin, 10, ctx.boldFont, black);
      const durW = ctx.font.widthOfTextAtSize(exp.duration || "", 8);
      drawTextLine(ctx, exp.duration || "", ctx.margin + ctx.width - durW, 8, ctx.font, grey);
      ctx.y -= 13;
      drawTextLine(ctx, exp.company || "", ctx.margin, 9, ctx.font, grey);
      ctx.y -= 14;
      for (const bullet of (exp.bullets || [])) {
        ctx = ensureSpace(ctx, 50);
        ctx = drawWrappedBlock(ctx, `- ${bullet}`, 9, 8);
      }
      ctx.y -= 6;
    }
  }

  // Education
  ctx = drawProjects(ctx, content, section);
  if ((content.education || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: grey });
    ctx.y -= 14;
    drawTextLine(ctx, "EDUCATION", ctx.margin, 11, ctx.boldFont, black);
    ctx.y -= 16;
    for (const edu of content.education) {
      ctx = ensureSpace(ctx, 50);
      drawTextLine(ctx, edu.degree || "", ctx.margin, 10, ctx.boldFont, black);
      ctx.y -= 13;
      drawTextLine(ctx, `${edu.school || ""} - ${edu.year || ""}`, ctx.margin, 9, ctx.font, grey);
      ctx.y -= 16;
    }
  }

  // Skills
  if ((content.skills || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: grey });
    ctx.y -= 14;
    drawTextLine(ctx, "SKILLS", ctx.margin, 11, ctx.boldFont, black);
    ctx.y -= 14;
    ctx = drawWrappedBlock(ctx, content.skills.join("  |  "), 9);
  }

  return drawCertifications(ctx, content, section);
}

// ─── TEMPLATE 2: MODERN TECH ───────────────────────────────────────────────
function renderModern(ctx: DrawContext, content: ResumeContent): DrawContext {
  const blue = rgb(0.1, 0.45, 0.82);
  const dark = rgb(0.12, 0.12, 0.14);
  const mid = rgb(0.4, 0.4, 0.45);
  const section: SectionStyle = {
    heading: (ctx, title) => {
      drawTextLine(ctx, title.toUpperCase(), ctx.margin, 10, ctx.boldFont, blue);
      ctx.y -= 16;
    },
    title: dark, body: mid, size: 9,
  };

  // Bold name header with blue accent bar
  ctx.page.drawRectangle({ x: ctx.margin, y: ctx.y - 4, width: 4, height: 28, color: blue });
  drawTextLine(ctx, content.name.toUpperCase(), ctx.margin + 14, 22, ctx.boldFont, dark);
  ctx.y -= 18;

  // Contact on same line as accent
  drawContact(ctx, content, { x: ctx.margin + 14, size: 9, color: mid, sep: "  -  " });
  ctx.y -= 20;

  // Blue accent line
  ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 2, color: blue });
  ctx.y -= 18;

  // Summary
  drawTextLine(ctx, "ABOUT", ctx.margin, 10, ctx.boldFont, blue);
  ctx.y -= 14;
  ctx = drawWrappedBlock(ctx, content.summary, 9, 0, mid);
  ctx.y -= 10;

  // Skills as tag-style grid — FIXED: safe rectangle positioning
  if ((content.skills || []).length > 0) {
    drawTextLine(ctx, "TECHNICAL SKILLS", ctx.margin, 10, ctx.boldFont, blue);
    ctx.y -= 16;
    let xPos = ctx.margin;
    for (const skill of content.skills) {
      const skillW = ctx.font.widthOfTextAtSize(skill, 8) + 14;
      if (xPos + skillW > ctx.margin + ctx.width) {
        xPos = ctx.margin;
        ctx.y -= 18;
        ctx = ensureSpace(ctx, 50);
      }
      // Tag background — ensure y doesn't go negative
      const rectY = Math.max(ctx.y - 4, 10);
      ctx.page.drawRectangle({ x: xPos, y: rectY, width: skillW, height: 16, color: rgb(0.92, 0.95, 0.99), borderColor: rgb(0.8, 0.85, 0.92), borderWidth: 0.5 });
      ctx.page.drawText(skill, { x: xPos + 7, y: ctx.y, size: 8, font: ctx.font, color: dark });
      xPos += skillW + 6;
    }
    ctx.y -= 24;
  }

  // Experience — FIXED: replaced ▸ with -
  if ((content.experience || []).length > 0) {
    drawTextLine(ctx, "EXPERIENCE", ctx.margin, 10, ctx.boldFont, blue);
    ctx.y -= 16;
    for (const exp of content.experience) {
      ctx = ensureSpace(ctx, 80);
      drawTextLine(ctx, exp.title || "", ctx.margin, 10, ctx.boldFont, dark);
      ctx.y -= 13;
      drawTextLine(ctx, `${exp.company || ""}  -  ${exp.duration || ""}`, ctx.margin, 8, ctx.font, mid);
      ctx.y -= 14;
      for (const bullet of (exp.bullets || [])) {
        ctx = ensureSpace(ctx, 50);
        ctx = drawWrappedBlock(ctx, `- ${bullet}`, 9, 8, mid);
      }
      ctx.y -= 8;
    }
  }

  // Education
  ctx = drawProjects(ctx, content, section);
  if ((content.education || []).length > 0) {
    drawTextLine(ctx, "EDUCATION", ctx.margin, 10, ctx.boldFont, blue);
    ctx.y -= 16;
    for (const edu of content.education) {
      ctx = ensureSpace(ctx, 50);
      drawTextLine(ctx, `${edu.degree || ""}  -  ${edu.school || ""} (${edu.year || ""})`, ctx.margin, 9, ctx.font, dark);
      ctx.y -= 14;
    }
  }

  return drawCertifications(ctx, content, section);
}

// ─── TEMPLATE 3: EXECUTIVE PROFESSIONAL ─────────────────────────────────────
function renderExecutive(ctx: DrawContext, content: ResumeContent): DrawContext {
  const navy = rgb(0.1, 0.15, 0.3);
  const gold = rgb(0.55, 0.45, 0.25);
  const body = rgb(0.2, 0.2, 0.22);
  const section: SectionStyle = {
    heading: (ctx, title) => {
      ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + 120, y: ctx.y }, thickness: 0.5, color: gold });
      ctx.y -= 14;
      drawTextLine(ctx, title, ctx.margin, 12, ctx.boldFont, navy);
      ctx.y -= 16;
    },
    title: navy, body: body, size: 9,
  };

  drawTextLine(ctx, content.name.toUpperCase(), ctx.margin, 26, ctx.boldFont, navy);
  ctx.y -= 18;

  if ((content.experience || []).length > 0) {
    drawTextLine(ctx, content.experience[0].title || "", ctx.margin, 12, ctx.font, gold);
    ctx.y -= 16;
  }

  drawContact(ctx, content, { x: ctx.margin, size: 9, color: body, sep: "  |  " });
  ctx.y -= 14;

  ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 1.5, color: navy });
  ctx.y -= 3;
  ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: gold });
  ctx.y -= 20;

  drawTextLine(ctx, "Executive Summary", ctx.margin, 12, ctx.boldFont, navy);
  ctx.y -= 16;
  ctx = drawWrappedBlock(ctx, content.summary, 9.5, 0, body);
  ctx.y -= 14;

  if ((content.experience || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + 120, y: ctx.y }, thickness: 0.5, color: gold });
    ctx.y -= 14;
    drawTextLine(ctx, "Professional Experience", ctx.margin, 12, ctx.boldFont, navy);
    ctx.y -= 18;
    for (const exp of content.experience) {
      ctx = ensureSpace(ctx, 90);
      drawTextLine(ctx, (exp.title || "").toUpperCase(), ctx.margin, 10, ctx.boldFont, navy);
      ctx.y -= 14;
      drawTextLine(ctx, exp.company || "", ctx.margin, 9, ctx.boldFont, gold);
      const durW = ctx.font.widthOfTextAtSize(exp.duration || "", 8);
      drawTextLine(ctx, exp.duration || "", ctx.margin + ctx.width - durW, 8, ctx.font, body);
      ctx.y -= 15;
      for (const bullet of (exp.bullets || [])) {
        ctx = ensureSpace(ctx, 50);
        ctx = drawWrappedBlock(ctx, `-- ${bullet}`, 9, 10, body);
      }
      ctx.y -= 10;
    }
  }

  ctx = drawProjects(ctx, content, section);
  if ((content.education || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + 120, y: ctx.y }, thickness: 0.5, color: gold });
    ctx.y -= 14;
    drawTextLine(ctx, "Education", ctx.margin, 12, ctx.boldFont, navy);
    ctx.y -= 16;
    for (const edu of content.education) {
      ctx = ensureSpace(ctx, 50);
      drawTextLine(ctx, edu.degree || "", ctx.margin, 10, ctx.boldFont, navy);
      ctx.y -= 13;
      drawTextLine(ctx, `${edu.school || ""} - ${edu.year || ""}`, ctx.margin, 9, ctx.font, body);
      ctx.y -= 18;
    }
  }

  if ((content.skills || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + 120, y: ctx.y }, thickness: 0.5, color: gold });
    ctx.y -= 14;
    drawTextLine(ctx, "Core Competencies", ctx.margin, 12, ctx.boldFont, navy);
    ctx.y -= 14;
    ctx = drawWrappedBlock(ctx, content.skills.join("  -  "), 9, 0, body);
  }

  return drawCertifications(ctx, content, section);
}

// ─── TEMPLATE 4: MINIMAL CLEAN ──────────────────────────────────────────────
function renderMinimal(ctx: DrawContext, content: ResumeContent): DrawContext {
  const dark = rgb(0.15, 0.15, 0.15);
  const light = rgb(0.55, 0.55, 0.55);
  const lineColor = rgb(0.85, 0.85, 0.85);
  const section: SectionStyle = {
    heading: (ctx, title) => {
      ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.3, color: lineColor });
      ctx.y -= 14;
      drawTextLine(ctx, title, ctx.margin, 9, ctx.boldFont, light);
      ctx.y -= 16;
    },
    title: dark, body: dark, size: 8.5,
  };

  drawTextLine(ctx, content.name, ctx.margin, 20, ctx.boldFont, dark);
  ctx.y -= 15;
  drawContact(ctx, content, { x: ctx.margin, size: 8.5, color: light, sep: "  -  " });
  ctx.y -= 16;

  ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.3, color: lineColor });
  ctx.y -= 20;

  ctx = drawWrappedBlock(ctx, content.summary, 9, 0, dark);
  ctx.y -= 16;

  if ((content.experience || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.3, color: lineColor });
    ctx.y -= 14;
    drawTextLine(ctx, "Experience", ctx.margin, 9, ctx.boldFont, light);
    ctx.y -= 16;
    for (const exp of content.experience) {
      ctx = ensureSpace(ctx, 80);
      drawTextLine(ctx, exp.title || "", ctx.margin, 10, ctx.boldFont, dark);
      ctx.y -= 12;
      drawTextLine(ctx, exp.company || "", ctx.margin, 8.5, ctx.font, light);
      const durW = ctx.font.widthOfTextAtSize(exp.duration || "", 8);
      drawTextLine(ctx, exp.duration || "", ctx.margin + ctx.width - durW, 8, ctx.font, light);
      ctx.y -= 14;
      for (const bullet of (exp.bullets || [])) {
        ctx = ensureSpace(ctx, 50);
        ctx = drawWrappedBlock(ctx, `- ${bullet}`, 8.5, 6, dark);
      }
      ctx.y -= 8;
    }
  }

  ctx = drawProjects(ctx, content, section);
  if ((content.education || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.3, color: lineColor });
    ctx.y -= 14;
    drawTextLine(ctx, "Education", ctx.margin, 9, ctx.boldFont, light);
    ctx.y -= 16;
    for (const edu of content.education) {
      ctx = ensureSpace(ctx, 50);
      drawTextLine(ctx, `${edu.degree || ""}, ${edu.school || ""} - ${edu.year || ""}`, ctx.margin, 9, ctx.font, dark);
      ctx.y -= 14;
    }
  }

  if ((content.skills || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.3, color: lineColor });
    ctx.y -= 14;
    drawTextLine(ctx, "Skills", ctx.margin, 9, ctx.boldFont, light);
    ctx.y -= 14;
    ctx = drawWrappedBlock(ctx, content.skills.join(", "), 8.5, 0, dark);
  }

  return drawCertifications(ctx, content, section);
}

// ─── TEMPLATE 5: IMPACT-FOCUSED ─────────────────────────────────────────────
function renderImpact(ctx: DrawContext, content: ResumeContent): DrawContext {
  const dark = rgb(0.1, 0.1, 0.1);
  const accent = rgb(0.15, 0.5, 0.35);
  const mid = rgb(0.35, 0.35, 0.38);
  const section: SectionStyle = {
    heading: (ctx, title) => {
      ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: accent });
      ctx.y -= 14;
      drawTextLine(ctx, title.toUpperCase(), ctx.margin, 10, ctx.boldFont, accent);
      ctx.y -= 16;
    },
    title: dark, body: dark, size: 9,
  };

  // Name + accent block
  ctx.page.drawRectangle({ x: ctx.margin, y: ctx.y - 8, width: ctx.width, height: 36, color: rgb(0.96, 0.97, 0.96) });
  drawTextLine(ctx, content.name.toUpperCase(), ctx.margin + 10, 22, ctx.boldFont, dark);
  ctx.y -= 18;
  drawContact(ctx, content, { x: ctx.margin + 10, size: 9, color: mid, sep: "  |  " });
  ctx.y -= 24;

  // Summary as "Value Proposition"
  drawTextLine(ctx, "VALUE PROPOSITION", ctx.margin, 10, ctx.boldFont, accent);
  ctx.y -= 14;
  ctx = drawWrappedBlock(ctx, content.summary, 9.5, 0, dark);
  ctx.y -= 10;

  // Key achievements — FIXED: ensureSpace before rectangle, replaced ★ with *
  const topAchievements = (content.experience || []).flatMap(e => e.bullets || []).slice(0, 3);
  if (topAchievements.length > 0) {
    // Wrapped: a full bullet is longer than one line and used to run off the page.
    const lines = topAchievements.flatMap((a) => wrapText(`*  ${a}`, ctx.width - 16, 9, ctx.boldFont));
    const blockHeight = lines.length * 13 + 24;
    ctx = ensureSpace(ctx, blockHeight + 40);
    ctx.page.drawRectangle({ x: ctx.margin, y: ctx.y - blockHeight + 12, width: ctx.width, height: blockHeight, color: rgb(0.95, 0.97, 0.95) });
    drawTextLine(ctx, "KEY ACHIEVEMENTS", ctx.margin + 8, 10, ctx.boldFont, accent);
    ctx.y -= 16;
    for (const line of lines) {
      drawTextLine(ctx, line, ctx.margin + 8, 9, ctx.boldFont, dark);
      ctx.y -= 13;
    }
    ctx.y -= 10;
  }

  // Experience — FIXED: replaced ▶ with -
  if ((content.experience || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 1, color: accent });
    ctx.y -= 14;
    drawTextLine(ctx, "CAREER PROGRESSION", ctx.margin, 10, ctx.boldFont, accent);
    ctx.y -= 18;
    for (const exp of content.experience) {
      ctx = ensureSpace(ctx, 80);
      drawTextLine(ctx, exp.title || "", ctx.margin, 10, ctx.boldFont, dark);
      const durW = ctx.font.widthOfTextAtSize(exp.duration || "", 8);
      drawTextLine(ctx, exp.duration || "", ctx.margin + ctx.width - durW, 8, ctx.font, mid);
      ctx.y -= 13;
      drawTextLine(ctx, exp.company || "", ctx.margin, 9, ctx.font, accent);
      ctx.y -= 14;
      for (const bullet of (exp.bullets || [])) {
        ctx = ensureSpace(ctx, 50);
        ctx = drawWrappedBlock(ctx, `- ${bullet}`, 9, 8, dark);
      }
      ctx.y -= 8;
    }
  }

  ctx = drawProjects(ctx, content, section);
  if ((content.education || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: accent });
    ctx.y -= 14;
    drawTextLine(ctx, "EDUCATION", ctx.margin, 10, ctx.boldFont, accent);
    ctx.y -= 16;
    for (const edu of content.education) {
      ctx = ensureSpace(ctx, 50);
      drawTextLine(ctx, edu.degree || "", ctx.margin, 10, ctx.boldFont, dark);
      ctx.y -= 12;
      drawTextLine(ctx, `${edu.school || ""} - ${edu.year || ""}`, ctx.margin, 9, ctx.font, mid);
      ctx.y -= 16;
    }
  }

  if ((content.skills || []).length > 0) {
    ctx.page.drawLine({ start: { x: ctx.margin, y: ctx.y }, end: { x: ctx.margin + ctx.width, y: ctx.y }, thickness: 0.5, color: accent });
    ctx.y -= 14;
    drawTextLine(ctx, "CORE SKILLS", ctx.margin, 10, ctx.boldFont, accent);
    ctx.y -= 14;
    ctx = drawWrappedBlock(ctx, content.skills.join("  -  "), 9, 0, dark);
  }

  return drawCertifications(ctx, content, section);
}

// ─── MAIN EXPORT ────────────────────────────────────────────────────────────
export async function generateResumePdf(rawContent: ResumeContent, template: TemplateType): Promise<Uint8Array> {
  // Standard fonts only cover WinAnsi: "Rs" sign, Indic scripts or emoji used to throw and fail the download.
  const content = sanitizeDeep(rawContent);
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([612, 792]);

  let ctx: DrawContext = { doc, page, font, boldFont, y: 750, margin: 50, width: 512 };

  try {
    switch (template) {
      case "classic": ctx = renderClassic(ctx, content); break;
      case "modern": ctx = renderModern(ctx, content); break;
      case "executive": ctx = renderExecutive(ctx, content); break;
      case "minimal": ctx = renderMinimal(ctx, content); break;
      case "impact": ctx = renderImpact(ctx, content); break;
    }
  } catch (err) {
    console.error(`PDF template "${template}" render error:`, err);
    throw err;
  }

  return doc.save();
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  downloadBytes(bytes, filename, "application/pdf");
}

/** The cover letter, one plain layout that matches the Classic template. */
export async function generateLetterPdf(sender: { name: string; contact: string }, text: string): Promise<Uint8Array> {
  const s = sanitizeDeep({ ...sender, paragraphs: text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => p.split("\n")) });
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  let ctx: DrawContext = { doc, page: doc.addPage([612, 792]), font, boldFont, y: 720, margin: 64, width: 612 - 128 };
  drawTextLine(ctx, s.name, ctx.margin, 17, boldFont);
  ctx.y -= 17;
  for (const line of wrapText(s.contact, ctx.width, 9.5, font)) { drawTextLine(ctx, line, ctx.margin, 9.5, font, rgb(0.35, 0.35, 0.35)); ctx.y -= 13; }
  ctx.y -= 20;
  for (const p of s.paragraphs) {
    for (const part of p) {
      for (const line of wrapText(part, ctx.width, 11, font)) {
        ctx = ensureSpace(ctx, 60);
        drawTextLine(ctx, line, ctx.margin, 11, font);
        ctx.y -= 16;
      }
    }
    ctx.y -= 10;
  }
  return doc.save();
}
