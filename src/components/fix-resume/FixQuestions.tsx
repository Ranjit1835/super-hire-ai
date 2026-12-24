// Asks the buyer for the facts only they have, and puts the answers into the fixed resume.
import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FixedContent } from "@/components/fix-resume/ResumePreview";
import type { CheckChange } from "@/components/fix-resume/FixChecks";

export interface FixQuestion { bullet: string; ask: string }
export interface AnsweredFix { fixedContent: FixedContent; checks: CheckChange[]; questions: FixQuestion[]; unused: string[]; problems: string[] }

export function FixQuestions({ source, content, questions, onAnswered }: {
  source: { guestToken: string } | { resumeAnalysisId: string };
  content: FixedContent;
  questions: FixQuestion[];
  onAnswered: (fix: AnsweredFix) => void;
}) {
  // Decided when the page opens, so a box doesn't vanish while someone types in the resume below.
  const [ask, setAsk] = useState({ phone: !content.phone, link: !content.links?.length });
  const [phone, setPhone] = useState("");
  const [link, setLink] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => { setAnswers({}); }, [questions]);

  if (!ask.phone && !ask.link && !questions.length) {
    return done ? <p role="status" className="mb-8 text-sm text-foreground">{done}</p> : null;
  }
  const filled = questions.filter((q) => answers[q.bullet]?.trim());
  const count = filled.length + (phone.trim() ? 1 : 0) + (link.trim() ? 1 : 0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setDone("");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY };
      if ("resumeAnalysisId" in source) {
        const token = (await supabase.auth.getSession()).data.session?.access_token;
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fix-answers`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...source, content, phone: phone.trim(), link: link.trim(), answers: filled.map((q) => ({ bullet: q.bullet, answer: answers[q.bullet].trim() })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We couldn't add your answers. Please try again.");
      const fix = data as AnsweredFix;
      const notUsed = fix.unused.length + fix.problems.length;
      const added = count - notUsed;
      setAsk({ phone: ask.phone && !fix.fixedContent.phone, link: ask.link && !fix.fixedContent.links?.length });
      if (!fix.problems.includes("phone")) setPhone("");
      if (!fix.problems.includes("link")) setLink("");
      setDone(added > 0 ? `Added ${added} ${added === 1 ? "answer" : "answers"} to your resume.` : "");
      setError([
        fix.problems.includes("phone") ? "Check the phone number: it needs at least 10 digits." : "",
        fix.problems.includes("link") ? "Check the link: paste it from your browser, like linkedin.com/in/yourname." : "",
        fix.unused.length ? "We couldn't use one of your answers. Try a number, like 40 users." : "",
      ].filter(Boolean).join(" "));
      onAnswered(fix);
    } catch (err) {
      setError(err instanceof TypeError ? "Connection problem. Check your internet and try again." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-8 rounded-xl border border-primary/30 bg-card p-5" aria-labelledby="questions-title">
      <h2 id="questions-title" className="text-lg font-bold text-foreground">Make it stronger with what only you know</h2>
      <p className="mt-1 text-sm text-muted-foreground">Answer what you can and skip the rest. Use real numbers: interviewers ask about them.</p>
      <div className="mt-4 space-y-5">
        {ask.phone && (
          <div>
            <label htmlFor="q-phone" className="text-sm font-medium text-foreground">Your phone number</label>
            <Input id="q-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} className="mt-1 max-w-md bg-card text-base" />
          </div>
        )}
        {ask.link && (
          <div>
            <label htmlFor="q-link" className="text-sm font-medium text-foreground">Your LinkedIn or GitHub link</label>
            <Input id="q-link" inputMode="url" autoCapitalize="none" value={link} onChange={(e) => setLink(e.target.value)} maxLength={300} className="mt-1 max-w-md bg-card text-base" />
          </div>
        )}
        {questions.map((q, i) => (
          <div key={q.bullet}>
            <p className="text-sm text-muted-foreground">“{q.bullet}”</p>
            <label htmlFor={`q-${i}`} className="mt-1 block text-sm font-medium text-foreground">{q.ask}</label>
            <Input id={`q-${i}`} value={answers[q.bullet] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.bullet]: e.target.value })} maxLength={120} className="mt-1 max-w-md bg-card text-base" />
          </div>
        ))}
      </div>
      <Button type="submit" className="mt-5 w-full sm:w-auto" disabled={busy || count === 0}>
        {busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> Adding…</> : "Add to my resume"}
      </Button>
      {done && <p role="status" className="mt-3 text-sm text-foreground">{done}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </form>
  );
}
