// The parts of the free report that prove it read *this* resume: what it was judged as, the one
// change that matters most, one of their own bullets rewritten, what they already do well (with
// their own words quoted) and the code-computed ATS checklist. All fields are optional because
// reports made before prompt v2 don't have them.
import { ArrowRight, CheckCircle2, Crosshair, Quote, Sparkles, ThumbsUp, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Placeholders, hasPlaceholder } from "@/lib/resume-placeholders";
import type { AnalysisResult, AtsCheck } from "@/lib/analysis-types";

export function AnalyzedAs({ targetRole, seniority }: { targetRole?: string | null; seniority?: string | null }) {
  if (!targetRole) return null;
  return (
    <p className="text-sm text-muted-foreground" data-testid="analyzed-as">
      Reviewed as <span className="font-semibold text-foreground">{targetRole}</span>
      {seniority && <> · <span className="text-foreground">{seniority}</span></>}
    </p>
  );
}

export function TopPriority({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <Crosshair className="h-5 w-5 shrink-0 text-primary mt-0.5" />
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">If you change one thing</p>
        <p className="text-sm text-foreground leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

export function BeforeAfter({ pair }: { pair?: AnalysisResult["beforeAfter"] }) {
  if (!pair?.before || !pair.after) return null;
  return (
    <section className="mb-8" aria-labelledby="before-after-title">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-primary/10 text-primary"><Sparkles className="h-5 w-5" /></div>
        <h3 id="before-after-title" className="text-base sm:text-lg font-bold text-foreground">One of your bullets, rewritten</h3>
      </div>
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-destructive mb-2">Your resume now</p>
          <p className="text-sm text-muted-foreground leading-relaxed">{pair.before}</p>
        </div>
        <div className="hidden md:flex items-center justify-center text-muted-foreground"><ArrowRight className="h-5 w-5" /></div>
        <div className="rounded-xl border border-success/30 bg-success/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-success mb-2">Recruiter-ready</p>
          <p className="text-sm text-foreground leading-relaxed"><Placeholders text={pair.after} /></p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        {hasPlaceholder(pair.after)
          ? "Text in [brackets] is a number only you know. Fill it in before you send the resume."
          : "Written only from facts in your resume."}
      </p>
    </section>
  );
}

export function Strengths({ items }: { items?: AnalysisResult["strengths"] }) {
  if (!items?.length) return null;
  return (
    <section className="mb-8" aria-labelledby="strengths-title">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-success/10 text-success"><ThumbsUp className="h-5 w-5" /></div>
        <h3 id="strengths-title" className="text-base sm:text-lg font-bold text-foreground">What's already working</h3>
        <Badge variant="secondary" className="text-xs">{items.length}</Badge>
      </div>
      <ul className="space-y-3">
        {items.map((s, i) => (
          <li key={i} className="rounded-xl border border-success/20 bg-success/5 p-4">
            <p className="text-sm font-semibold text-foreground mb-1">{s.point}</p>
            <EvidenceQuote text={s.evidence} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EvidenceQuote({ text }: { text?: string }) {
  if (!text) return null;
  const missing = /^MISSING:/i.test(text);
  return (
    <p className={`flex items-start gap-1.5 text-xs leading-relaxed ${missing ? "text-warning" : "text-muted-foreground"}`}>
      <Quote className="h-3 w-3 shrink-0 mt-0.5" aria-hidden />
      {/* Quotes now keep their own line, so drop the bullet mark that comes with it. */}
      <span>{missing ? `Not found in your resume: ${text.replace(/^MISSING:\s*/i, "")}` : `“${text.replace(/^\s*[•●▪◦‣∙·*–-]\s+/, "")}”`}</span>
    </p>
  );
}

export function AtsChecklist({ checks }: { checks?: AtsCheck[] }) {
  if (!checks?.length) return null;
  const failed = checks.filter((c) => !c.passed).length;
  return (
    <section className="mb-8" aria-labelledby="ats-checks-title">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-lg bg-info/10 text-info"><CheckCircle2 className="h-5 w-5" /></div>
        <h3 id="ats-checks-title" className="text-base sm:text-lg font-bold text-foreground">ATS checks</h3>
        {/* Lead with what fails: "7/10 passed" read as "mostly fine" next to a low score. */}
        <Badge variant={failed ? "destructive" : "secondary"} className="text-xs">
          {failed ? `${failed} of ${checks.length} failed` : `All ${checks.length} passed`}
        </Badge>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {[...checks].sort((a, b) => Number(a.passed) - Number(b.passed)).map((c) => (
          <li key={c.id} className="flex items-start gap-2.5 rounded-lg border border-border/60 p-3">
            {c.passed
              ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" aria-label="Passed" />
              : <XCircle className="h-4 w-4 shrink-0 text-destructive mt-0.5" aria-label="Failed" />}
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{c.label}</p>
              <p className="text-xs text-muted-foreground">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
