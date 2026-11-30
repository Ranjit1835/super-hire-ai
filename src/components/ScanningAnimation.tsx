// Analysis loading screen, recruiter's-desk direction: a resume page on the desk being marked up in
// red pen while a checklist of the real checks ticks along. Nothing here pretends to be a result:
// no live-looking scores, and the last step stays "working" until the report actually arrives.
import { memo, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check } from "lucide-react";
import "@/styles/paper.css";

const STEPS = [
  "Reading your PDF the way an ATS does",
  "Checking contact details, headings and dates",
  "Counting bullets that show a number",
  "Finding the role and level you're aiming for",
  "Matching keywords recruiters search for",
  "Running the 6-second recruiter scan",
  "Writing your report and one free rewrite",
];
const STEP_MS = 2600;

// Lines of the sample page: width %, and which mark (if any) the red pen leaves on it.
type Mark = "circle" | "underline" | "strike" | "tick" | null;
const LINES: { w: number; mark: Mark; note?: string; heading?: boolean }[] = [
  { w: 52, mark: null, heading: true },
  { w: 78, mark: "underline", note: "role unclear?" },
  { w: 30, mark: null, heading: true },
  { w: 88, mark: "circle", note: "number?" },
  { w: 74, mark: null },
  { w: 82, mark: "strike", note: "weak verb" },
  { w: 66, mark: "tick" },
  { w: 34, mark: null, heading: true },
  { w: 86, mark: "underline", note: "keyword" },
  { w: 70, mark: null },
  { w: 28, mark: null, heading: true },
  { w: 62, mark: "tick" },
];
const MARK_ORDER = LINES.map((l, i) => (l.mark ? i : -1)).filter((i) => i >= 0);

function useElapsed() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setS((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return s;
}

export const ScanningAnimation = memo(function ScanningAnimation() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const elapsed = useElapsed();

  useEffect(() => {
    // Stops on the last step: it only completes when the real report replaces this screen.
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), STEP_MS);
    return () => clearInterval(t);
  }, []);

  // One more pen mark appears per step, so the page fills up as the checklist advances.
  const marksShown = Math.min(MARK_ORDER.length, step + 1);
  const shown = new Set(MARK_ORDER.slice(0, marksShown));

  return (
    <div className="theme-paper min-h-screen">
      <main className="pt-28 sm:pt-32 pb-16 px-4" role="status" aria-live="polite">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-10 lg:gap-16">
          {/* The page on the desk */}
          <div className="relative w-[280px] sm:w-[300px] sm:mr-28 shrink-0" aria-hidden>
            <div className="absolute inset-0 translate-x-2 translate-y-2 rotate-[1.5deg] rounded-sm bg-card/70 border border-border" />
            <div className="relative rounded-sm bg-card border border-border shadow-[0_18px_40px_-24px_rgba(29,27,23,0.45)] px-6 py-7 -rotate-[0.8deg]">
              <div className="h-3.5 w-2/5 rounded-sm bg-foreground/80 mb-1.5" />
              <div className="h-2 w-3/5 rounded-sm bg-foreground/25 mb-5" />
              {LINES.map((l, i) => {
                const on = shown.has(i);
                return (
                  <div key={i} className={`relative flex items-center ${l.heading ? "mt-4 mb-2" : "mb-2.5"}`}>
                    <div
                      className={`rounded-sm ${l.heading ? "h-2 bg-foreground/60" : "h-1.5 bg-foreground/20"}`}
                      style={{ width: `${l.w}%` }}
                    />
                    {on && l.mark === "underline" && (
                      <motion.svg className="absolute left-0 -bottom-1.5 overflow-visible" width={`${l.w}%`} height="6" viewBox="0 0 100 6" preserveAspectRatio="none">
                        <motion.path d="M0 3 Q 12 0 25 3 T 50 3 T 75 3 T 100 3" fill="none" stroke="hsl(var(--primary))" strokeWidth="1.6" vectorEffect="non-scaling-stroke"
                          initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: "easeOut" }} />
                      </motion.svg>
                    )}
                    {on && l.mark === "strike" && (
                      <motion.div className="absolute left-0 top-1/2 h-[2px] bg-primary origin-left" style={{ width: `${l.w * 0.45}%` }}
                        initial={{ scaleX: reduce ? 1 : 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5 }} />
                    )}
                    {on && l.mark === "circle" && (
                      <motion.div className="absolute -left-2 -top-2 h-[calc(100%+16px)] pen-circle" style={{ width: `calc(${l.w * 0.5}% + 16px)` }}
                        initial={{ opacity: reduce ? 1 : 0, scale: reduce ? 1 : 1.15 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} />
                    )}
                    {on && l.mark === "tick" && (
                      <motion.span className="absolute -left-5 text-primary" initial={{ opacity: reduce ? 1 : 0 }} animate={{ opacity: 1 }}>
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </motion.span>
                    )}
                    {on && l.note && (
                      <motion.span
                        className="font-hand text-primary text-[19px] leading-none absolute left-[calc(100%+34px)] -rotate-3 whitespace-nowrap hidden sm:block"
                        initial={{ opacity: reduce ? 1 : 0, x: reduce ? 0 : -4 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: 0.3 }}
                      >
                        {l.note}
                      </motion.span>
                    )}
                  </div>
                );
              })}
              {/* The pen's reading line */}
              {!reduce && (
                <motion.div className="absolute left-4 right-4 h-px bg-primary/40"
                  animate={{ top: ["12%", "92%"] }} transition={{ duration: 3.2, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }} />
              )}
            </div>
          </div>

          {/* What's happening, for real */}
          <div className="w-full max-w-sm">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-2">Reviewing your resume</p>
            <h2 className="font-display text-3xl sm:text-4xl leading-tight mb-6">
              The red pen is out.
            </h2>
            <ol className="space-y-3">
              {STEPS.map((label, i) => {
                const done = i < step;
                const active = i === step;
                return (
                  <li key={label} className={`flex items-start gap-3 text-[15px] transition-colors ${done ? "text-foreground" : active ? "text-foreground font-medium" : "text-muted-foreground/60"}`}>
                    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${done ? "bg-primary border-primary text-primary-foreground" : active ? "border-primary" : "border-border"}`}>
                      {done ? <Check className="h-3 w-3" strokeWidth={3} /> : active ? (
                        <motion.span className="h-2 w-2 rounded-full bg-primary" animate={reduce ? undefined : { opacity: [1, 0.25, 1] }} transition={{ duration: 1.1, repeat: Infinity }} />
                      ) : null}
                    </span>
                    {label}
                  </li>
                );
              })}
            </ol>
            <p className="mt-6 text-sm text-muted-foreground tabular-nums">
              {elapsed < 30 ? `${elapsed}s · usually about 15–25 seconds` : `${elapsed}s · taking a little longer than usual, still working`}
            </p>
            <span className="sr-only">{STEPS[step]}</span>
          </div>
        </div>
      </main>
    </div>
  );
});
