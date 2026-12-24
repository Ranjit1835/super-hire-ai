// The start of the visitor's own fixed resume, before they pay for the rest.
import { useEffect, useState, type ReactNode } from "react";
import { Loader2, Lock, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface Preview {
  name: string;
  summary: string;
  first: { title: string; detail: string; bullets: string[] } | null;
  more: { jobs: number; projects: number; education: number; skills: number; certifications: number };
}

export const fixPreviewCall = (body: object) =>
  fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fix-preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify(body),
  });

const some = (n: number, one: string, many: string) => (n > 0 ? [`${n} ${n === 1 ? one : many}`] : []);

/** What is behind the payment, from what the fix really holds. */
export function restOfFix(m: Preview["more"]): string {
  const parts = [
    ...some(m.jobs, "more job", "more jobs"), ...some(m.projects, "project", "projects"),
    ...(m.skills ? ["skills"] : []), ...(m.education ? ["education"] : []), ...some(m.certifications, "certification", "certifications"),
    "a cover letter",
  ];
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
}

/** `fallback` is shown while there's nothing to preview, so the report never has a hole in it. */
export function FixPreview({ token, price, onFix, fallback }: { token: string; price: string; onFix: () => void; fallback: ReactNode }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    fixPreviewCall({ guestToken: token })
      .then((r) => r.json())
      .then((d) => { if (live && d?.preview?.summary) setPreview(d.preview); })
      .catch(() => {})
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [token]);

  if (!preview) {
    return (
      <>
        {fallback}
        {loading && (
          <p role="status" className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Rewriting the top of your resume so you can see it…
          </p>
        )}
      </>
    );
  }

  return (
    <section className="mb-10" aria-labelledby="preview-title">
      <h2 id="preview-title" className="text-xl font-bold text-foreground">Your resume, already fixed</h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">This is the top of it, written only from facts in your resume.</p>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="p-5 text-sm leading-relaxed text-foreground">
          {preview.name && <p className="text-lg font-bold">{preview.name}</p>}
          <h3 className="mt-3 border-b border-border pb-1 font-bold">Summary</h3>
          <p className="mt-2">{preview.summary}</p>
          {preview.first && (
            <>
              <h3 className="mt-5 font-bold">{preview.first.title}</h3>
              {preview.first.detail && <p className="text-muted-foreground">{preview.first.detail}</p>}
              <ul className="mt-2 list-disc space-y-1 pl-5">{preview.first.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
            </>
          )}
        </div>
        <div className="border-t border-border bg-primary/5 p-5">
          <p className="flex gap-2 text-sm text-foreground">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span>Get the whole resume: {restOfFix(preview.more)}. Edit it, then download as PDF and Word.</span>
          </p>
          <Button className="mt-4 w-full sm:w-auto" size="lg" onClick={onFix}><Wand2 className="mr-2 h-4 w-4" aria-hidden /> Get my fixed resume: {price}</Button>
        </div>
      </div>
    </section>
  );
}
