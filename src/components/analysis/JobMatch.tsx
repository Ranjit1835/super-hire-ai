// Paste a job post, see which of its requirements the resume already shows. Used on the guest report and
// the full report. The fix bought afterwards is aimed at the job compared last (fix-resume reads it).
import { useState } from "react";
import { Check, Loader2, Target, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { countStep } from "@/lib/visitor-stats";

export interface JobMatchResult { jobTitle: string; score: number; found: string[]; missing: string[]; niceToHave: string[] }

const MIN = 150;
const MAX = 12000;

function Terms({ title, items, found = false }: { title: string; items: string[]; found?: boolean }) {
  if (!items.length) return null;
  const Icon = found ? Check : X;
  return (
    <div>
      <p className="text-sm font-semibold text-foreground mb-2">{title} ({items.length})</p>
      <ul className="flex flex-wrap gap-2">
        {items.map((t) => (
          <li key={t} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${found ? "border-success/40 bg-success/10" : "border-destructive/30 bg-destructive/5"}`}>
            <Icon className={`h-3.5 w-3.5 ${found ? "text-success" : "text-destructive"}`} aria-hidden /> {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function JobMatch({ source, fixLabel, onFix }: {
  source: { guestToken: string } | { resumeAnalysisId: string };
  /** Leave out when the fix can't be aimed at this job any more. */
  fixLabel?: string;
  onFix?: () => void;
}) {
  const [jobText, setJobText] = useState("");
  const [match, setMatch] = useState<JobMatchResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const length = jobText.trim().length;

  const compare = async () => {
    setBusy(true);
    setError("");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY };
      if ("resumeAnalysisId" in source) {
        const token = (await supabase.auth.getSession()).data.session?.access_token;
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/job-match`, {
        method: "POST", headers, body: JSON.stringify({ ...source, jobText: jobText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.match) throw new Error(data.error || "We couldn't compare this job. Please try again.");
      setMatch(data.match);
      countStep("job_compared", "guestToken" in source ? "guest_report" : "full_report");
    } catch (e) {
      setError(e instanceof TypeError ? "Connection problem. Check your internet and try again." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="glass border-primary/20 mb-10">
      <CardContent className="pt-6">
        <h2 className="flex items-center gap-2 text-lg font-bold text-foreground"><Target className="h-5 w-5 text-primary" aria-hidden /> Applying for a specific job?</h2>
        {!match ? (
          <>
            <label htmlFor="job-text" className="block text-sm text-muted-foreground mt-1 mb-3">
              Paste the job description to see which of its requirements your resume already shows. Free.
            </label>
            <Textarea
              id="job-text"
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              maxLength={MAX}
              rows={6}
              placeholder="Paste the full job description here"
              className="bg-card text-base"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Button onClick={compare} disabled={busy || length < MIN}>
                {busy ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden /> Comparing…</> : "Compare with my resume"}
              </Button>
              {length > 0 && length < MIN && <p className="text-sm text-muted-foreground">Paste a little more, including the requirements.</p>}
            </div>
          </>
        ) : (
          <div className="mt-3 space-y-5" aria-live="polite">
            <p className="text-foreground">
              Your resume shows <strong>{match.found.length} of {match.found.length + match.missing.length + match.niceToHave.length}</strong> things
              {match.jobTitle ? <> the <strong>{match.jobTitle}</strong> post asks for</> : " this job post asks for"}. Match: <strong>{match.score}%</strong>
            </p>
            <Terms title="Found in your resume" items={match.found} found />
            <Terms title="Required, not found" items={match.missing} />
            <Terms title="Nice to have, not found" items={match.niceToHave} />
            <p className="text-sm text-muted-foreground">
              If you have done something on the "not found" list, write it in your resume using the same words. Don't add anything you can't talk about in an interview.
            </p>
            <div className="flex flex-wrap gap-3">
              {fixLabel && onFix && <Button onClick={onFix}>{fixLabel}</Button>}
              <Button variant="outline" onClick={() => { setMatch(null); setJobText(""); }}>Compare another job</Button>
            </div>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
