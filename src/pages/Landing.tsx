// Home page, recruiter's-desk direction (owner, 2026-11-30). Theme: src/styles/paper.css, scoped to
// this page and /pricing; the rest of the site keeps its own look.
import { RESUME_ACCEPT } from "@/lib/resume-file";
import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PublicNavbar } from "@/components/PublicNavbar";
import { useGuestResumeUpload } from "@/hooks/useGuestResumeUpload";
import { UploadFailurePanel } from "@/components/UploadFailurePanel";
import { ScanningAnimation } from "@/components/ScanningAnimation";
import { SEOHead } from "@/components/SEOHead";
import { faqs, faqJsonLd } from "@/components/landing/FAQSection";
import { PaperHero } from "@/components/paper/PaperHero";
import { PriceList } from "@/components/paper/PriceList";
import { softwareApplicationJsonLd } from "@/seo/schema";
import "@/styles/paper.css";

const PROOF = [
  { big: "10", text: "ATS checks run by code, not guessed: contact details, headings, dates, numbers in your bullets, and the personal details recruiters abroad expect removed." },
  { big: "Every line", text: "Read against the role and level your resume targets. Each note quotes the exact sentence it means, so you know what to change." },
  { big: "0", text: "Invented numbers. Where your resume doesn't have a figure, we leave a [bracket] for you to fill in, so nothing on it is untrue." },
];

const STEPS = [
  { n: "1", title: "Score it, free", text: "Upload a PDF. In about 15 seconds you see your score, the checks you fail and your biggest issue, quoted." },
  { n: "2", title: "Fix it", text: "Every bullet rewritten with your facts, in 5 ATS-safe templates. Buy it without making an account." },
  { n: "3", title: "Practise the interview", text: "An AI interviewer asks about the resume you just fixed, by voice, and scores your answers." },
];

export default function Landing() {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const retryInputRef = useRef<HTMLInputElement>(null);
  const { processing, failure, upload: handleGuestUpload, retry, reset } = useGuestResumeUpload();
  const pickFile = () => fileInputRef.current?.click();

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleGuestUpload(file);
  };

  if (failure && !processing) {
    return (
      <div className="theme-paper min-h-screen">
        <SiteHeader variant="paper" />
        <main className="pt-32 pb-16 px-4">
          <UploadFailurePanel failure={failure} onRetry={retry} onPickAnother={() => retryInputRef.current?.click()} />
          <input
            ref={retryInputRef}
            type="file"
            accept={RESUME_ACCEPT}
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void handleGuestUpload(f); }}
          />
          <p className="text-center mt-6"><button type="button" onClick={reset} className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2">Back to home</button></p>
        </main>
      </div>
    );
  }

  if (processing) {
    return (
      <div className="theme-paper min-h-screen">
        <SiteHeader variant="paper" />
        <ScanningAnimation />
      </div>
    );
  }

  return (
    <div className="theme-paper min-h-screen">
      <SEOHead
        title="Free ATS Resume Checker & AI Resume Fixer | HiResume"
        description="Check your resume's ATS score free in about 15 seconds, no sign-up. See the exact lines that cost you interviews, get one rewritten free, then fix the whole resume and practise with AI voice interviews."
        path="/"
        keywords="ATS resume checker, free ATS score checker, resume score checker, resume fixer, fix my resume, AI resume fix, AI mock interview, ATS friendly resume"
        breadcrumbs={[{ name: "Home", path: "/" }]}
        jsonLd={[faqJsonLd, softwareApplicationJsonLd()]}
      />
      <SiteHeader variant="paper" />

      <PaperHero dragOver={dragOver} setDragOver={setDragOver} onDrop={handleDrop} onFileSelect={handleGuestUpload} fileInputRef={fileInputRef} />

      <section className="bg-secondary border-y border-border px-4" aria-label="What the check does">
        <div className="max-w-6xl mx-auto py-14 grid gap-10 sm:grid-cols-3">
          {PROOF.map((p) => (
            <div key={p.big}>
              <p className="font-display text-5xl text-primary mb-2">{p.big}</p>
              <p className="text-muted-foreground leading-relaxed">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 py-20">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-display text-4xl sm:text-5xl mb-12">From six seconds to shortlisted</h2>
          <ol className="grid gap-10 md:grid-cols-3 list-none p-0 m-0">
            {STEPS.map((s) => (
              <li key={s.n} className="border-t-2 border-foreground pt-5">
                <p className="font-display text-xl text-primary mb-2">{s.n}</p>
                <h3 className="font-display text-2xl mb-2">{s.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="pricing" className="px-4 pb-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-4xl sm:text-5xl mb-3">The price list</h2>
          <PriceList onCheckResume={pickFile} />
          <p className="mt-6 text-sm"><Link to="/pricing" className="underline underline-offset-2 text-muted-foreground hover:text-foreground">Full pricing and what each includes</Link></p>
        </div>
      </section>

      <section className="px-4 pb-20" aria-labelledby="faq-title">
        <div className="max-w-4xl mx-auto">
          <h2 id="faq-title" className="font-display text-4xl mb-6">Questions</h2>
          <div className="border-t-2 border-foreground">
            {faqs.map((f) => (
              <details key={f.q} className="group border-b border-border py-4">
                <summary className="cursor-pointer list-none flex justify-between gap-4 font-display text-xl min-h-[44px] items-center">
                  {f.q}<span aria-hidden className="text-primary group-open:rotate-45 transition-transform text-2xl leading-none">+</span>
                </summary>
                <p className="text-muted-foreground leading-relaxed mt-2 max-w-3xl">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 bg-foreground text-background">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-6">
          <p className="font-display text-3xl sm:text-4xl">See what a recruiter would mark.</p>
          <button type="button" onClick={pickFile} className="min-h-[52px] px-6 rounded-md bg-background text-foreground font-semibold">
            Check my resume, free
          </button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
