// For someone who edited their resume and checked it again: how far it moved and what is still open.
import type { AtsCheck } from "@/lib/analysis-types";

export function ScoreProgress({ score, earlier, checks }: {
  score: number;
  earlier: { first: number; previous: number; versions: number };
  checks?: AtsCheck[];
}) {
  const open = (checks ?? []).filter((c) => !c.passed);
  const change = score - earlier.first;
  return (
    <section className="mb-10 rounded-xl border border-border bg-card p-5" aria-labelledby="progress-title">
      <h2 id="progress-title" className="text-lg font-bold text-foreground">
        {change > 0 ? `Up ${change} points since your first check` : change < 0 ? "This version scores lower than your first" : "Same score as your first check"}
      </h2>
      <p className="mt-2 flex items-baseline gap-3">
        <span className="text-2xl text-muted-foreground">{earlier.first}</span>
        <span aria-hidden>→</span><span className="sr-only">now</span>
        <span className="text-4xl font-bold text-primary">{score}</span>
        <span className="text-sm text-muted-foreground">version {earlier.versions}{earlier.previous !== earlier.first ? `, last one ${earlier.previous}` : ""}</span>
      </p>
      {open.length > 0 && (
        <>
          <p className="mt-4 text-sm font-semibold text-foreground">Still open</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-foreground">
            {open.slice(0, 4).map((c) => <li key={c.id}>{c.label}. <span className="text-muted-foreground">{c.detail}</span></li>)}
          </ul>
        </>
      )}
    </section>
  );
}
