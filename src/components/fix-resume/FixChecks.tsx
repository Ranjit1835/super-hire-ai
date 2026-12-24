// What the fix changed, by the same code checks the free report runs on any resume.
import { Check, X } from "lucide-react";

export interface CheckChange { id: string; label: string; passed: boolean; before: boolean; detail: string }

export function FixChecks({ checks }: { checks: CheckChange[] }) {
  if (!checks.length) return null;
  const before = checks.filter((c) => c.before).length;
  const after = checks.filter((c) => c.passed).length;
  const fixed = checks.filter((c) => c.passed && !c.before);
  const left = checks.filter((c) => !c.passed);
  return (
    <section className="mb-8 rounded-xl border border-border bg-card p-5" aria-labelledby="checks-title">
      <h2 id="checks-title" className="text-lg font-bold text-foreground">Before and after</h2>
      <p className="mt-1 text-sm text-muted-foreground">The ATS checks from your free report, run again on the fixed resume.</p>
      <p className="mt-4 flex items-baseline gap-3 text-foreground">
        <span className="text-2xl text-muted-foreground">{before}/{checks.length}</span>
        <span aria-hidden>→</span><span className="sr-only">now</span>
        <span className="text-4xl font-bold text-primary">{after}/{checks.length}</span>
        <span className="text-sm text-muted-foreground">checks passed</span>
      </p>
      <ul className="mt-4 space-y-2 text-sm">
        {fixed.map((c) => <li key={c.id} className="flex gap-2 text-foreground"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> <span>Fixed: {c.label}</span></li>)}
        {left.map((c) => <li key={c.id} className="flex gap-2 text-foreground"><X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden /> <span>Still open: {c.label}. <span className="text-muted-foreground">{c.detail}</span></span></li>)}
      </ul>
      {left.length > 0 && <p className="mt-3 text-sm text-muted-foreground">We left these because only you have the facts. Use Edit to add them.</p>}
    </section>
  );
}
