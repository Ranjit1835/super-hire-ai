// The cover letter that comes with a Resume Fix: written from the resume, edited here, taken as text, PDF or Word.
import { useEffect, useState } from "react";
import { Copy, Download, FileText, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { downloadBytes } from "@/lib/download";

interface Letter { company: string; jobTitle: string; paragraphs: string[] }
export interface LetterSender { name: string; contact: string }

export const letterText = (l: Letter, name: string) =>
  [`Dear ${l.company ? `${l.company} hiring team` : "Hiring Manager"},`, ...l.paragraphs, `Kind regards,\n${name}`].join("\n\n");

export function CoverLetter({ source, sender, targetJob }: {
  source: { guestToken: string } | { resumeAnalysisId: string };
  sender: LetterSender;
  targetJob: string;
}) {
  const { toast } = useToast();
  const [company, setCompany] = useState("");
  const [jobText, setJobText] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const call = async (body: object): Promise<Letter | null> => {
    const headers: Record<string, string> = { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY };
    if ("resumeAnalysisId" in source) {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/cover-letter`, { method: "POST", headers, body: JSON.stringify({ ...source, ...body }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "We couldn't write the letter. Please try again.");
    return data.letter ?? null;
  };

  useEffect(() => {
    // Bring back the last letter; without it the form is simply empty.
    call({ latest: true }).then((l) => { if (l) { setText(letterText(l, sender.name)); setCompany(l.company); } }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const write = async () => {
    setBusy(true);
    setError("");
    try {
      const letter = await call({ company, jobText: jobText.trim() });
      if (letter) setText(letterText(letter, sender.name));
    } catch (e) {
      setError(e instanceof TypeError ? "Connection problem. Check your internet and try again." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const fileName = `${sender.name.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_") || "My"}_Cover_Letter`;
  const download = async (kind: "pdf" | "docx") => {
    try {
      if (kind === "pdf") {
        const { generateLetterPdf } = await import("@/lib/pdf-generator");
        downloadBytes(await generateLetterPdf(sender, text), `${fileName}.pdf`, "application/pdf");
      } else {
        const { letterDocx, DOCX_TYPE } = await import("@/lib/docx-write");
        downloadBytes(letterDocx(sender, text), `${fileName}.docx`, DOCX_TYPE);
      }
    } catch (e) {
      toast({ title: "Download failed", description: (e as Error).message, variant: "destructive" });
    }
  };

  return (
    <section className="mt-12 rounded-xl border border-border bg-card p-5" aria-labelledby="letter-title">
      <h2 id="letter-title" className="flex items-center gap-2 text-lg font-bold text-foreground"><FileText className="h-5 w-5 text-primary" aria-hidden /> Your cover letter</h2>
      <p className="mt-1 text-sm text-muted-foreground">Included with your fix. Written only from facts in your resume{targetJob ? <>, for <strong className="text-foreground">{targetJob}</strong></> : ""}.</p>
      <div className="mt-4 grid gap-4">
        <div>
          <label htmlFor="letter-company" className="text-sm font-medium text-foreground">Company name (optional)</label>
          <Input id="letter-company" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={80} className="mt-1 max-w-md bg-card text-base" />
        </div>
        <div>
          <label htmlFor="letter-job" className="text-sm font-medium text-foreground">Job description (optional)</label>
          <p className="text-sm text-muted-foreground">{targetJob ? "Leave this empty to use the job you compared, or paste a different one." : "Paste it to have the letter match the job."}</p>
          <Textarea id="letter-job" value={jobText} onChange={(e) => setJobText(e.target.value)} maxLength={12000} rows={4} className="mt-1 bg-card text-base" />
        </div>
        <div>
          <Button onClick={write} disabled={busy} variant={text ? "outline" : "default"}>
            {busy ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> Writing…</> : text ? "Write a new letter" : "Write my cover letter"}
          </Button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {text && (
        <div className="mt-6">
          <label htmlFor="letter-text" className="text-sm font-medium text-foreground">Read it and change anything you like</label>
          <Textarea id="letter-text" value={text} onChange={(e) => setText(e.target.value)} rows={16} className="mt-1 bg-card text-base leading-relaxed" />
          <div className="mt-3 flex flex-wrap gap-3">
            <Button onClick={() => navigator.clipboard.writeText(text).then(() => toast({ title: "Copied" }), () => toast({ title: "Couldn't copy", description: "Select the text and copy it.", variant: "destructive" }))}><Copy className="mr-2 h-4 w-4" aria-hidden /> Copy</Button>
            <Button variant="outline" onClick={() => void download("pdf")}><Download className="mr-2 h-4 w-4" aria-hidden /> PDF</Button>
            <Button variant="outline" onClick={() => void download("docx")}><Download className="mr-2 h-4 w-4" aria-hidden /> Word</Button>
          </div>
        </div>
      )}
    </section>
  );
}
