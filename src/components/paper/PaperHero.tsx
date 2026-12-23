// Landing hero, recruiter's-desk direction: the promise on the left, a sample resume marked up in red
// pen on the right, with the kind of report a visitor gets. Everything in the sample is labelled
// as a sample; no invented users, ratings or results.
import { RESUME_ACCEPT } from "@/lib/resume-file";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Upload } from "lucide-react";

interface Props {
  dragOver: boolean;
  setDragOver: (v: boolean) => void;
  onDrop: (e: React.DragEvent) => void;
  onFileSelect: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
}

export function PaperHero({ dragOver, setDragOver, onDrop, onFileSelect, fileInputRef }: Props) {
  const uploadRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const el = uploadRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting), { threshold: 0 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const pick = () => fileInputRef.current?.click();

  return (
    <>
      <section className="pt-28 sm:pt-32 pb-16 sm:pb-20 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-12 lg:gap-16">
          <div className="flex-[1_1_420px] min-w-0">
            <h1 className="font-display text-[2.5rem] sm:text-6xl leading-[1.04] tracking-tight mb-6">
              A recruiter reads your resume for six seconds.{" "}
              <span className="text-primary">Here's what they mark.</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl">
              Upload your PDF and get the red pen: the lines that lose interviews, quoted back to you, and one of
              them rewritten on the spot. Free, no account.
            </p>

            <div
              ref={uploadRef}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={`rounded-lg border-2 border-dashed p-5 transition-colors ${dragOver ? "border-primary bg-card" : "border-border"}`}
            >
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={pick}
                  className="inline-flex items-center gap-2 min-h-[56px] px-6 rounded-md bg-foreground text-background text-lg font-semibold hover:bg-foreground/90 transition-colors"
                >
                  <Upload className="h-5 w-5" aria-hidden /> Upload your resume
                </button>
                <span className="text-sm text-muted-foreground">or drop it here · PDF or Word · about 15 seconds</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={RESUME_ACCEPT}
                className="hidden"
                aria-label="Upload resume file"
                onChange={(e) => {
                  if (e.target.files?.[0]) onFileSelect(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              Want to edit with AI instead? <Link to="/studio" className="underline underline-offset-2 hover:text-foreground">Try Resume Studio</Link>
            </p>
          </div>

          <figure className="flex-[1_1_460px] min-w-0 m-0" aria-label="Sample report on a sample resume">
            <div className="bg-card border border-border shadow-[0_30px_60px_-30px_rgba(60,45,20,0.35)] px-7 py-8 sm:px-10 -rotate-1 text-sm leading-relaxed">
              <p className="font-display text-2xl font-semibold">Priya Sharma</p>
              <p className="text-muted-foreground mb-4">Software Engineer · priya@example.com</p>
              <p className="text-xs tracking-[0.12em] font-semibold text-muted-foreground mb-1">EXPERIENCE</p>
              <p className="font-semibold mb-2">Acme Payments · 2021 – Present</p>
              <p className="pen-circle px-2 py-0.5 mb-1.5">• Responsible for developing REST APIs for the payments module</p>
              <p className="mb-1.5">• Cut settlement time from 6 hours to 40 minutes with Kafka</p>
              <p className="pen-underline mb-1.5">• Worked on Kubernetes migration</p>
              <p className="text-muted-foreground/70">• Wrote the on-call runbook …</p>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-5" aria-hidden>
              <p className="font-hand text-primary text-2xl leading-tight">Task, not result. What did these APIs do, at what scale?</p>
              <p className="font-hand text-primary text-2xl leading-tight">“Worked on” undersells it. How many services?</p>
            </div>
            <div className="mt-5 bg-foreground text-background rounded-md p-5">
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <p className="text-xs tracking-[0.12em] text-background/70">REVIEWED AS BACKEND ENGINEER · MID</p>
                <p className="font-display text-3xl">58<span className="text-base text-background/70">/100</span></p>
              </div>
              <p className="text-xs tracking-[0.12em] text-background/70 mb-1">REWRITTEN FOR YOU</p>
              <p className="text-base leading-snug">Built [N] Spring Boot REST APIs for payments, handling [N] transactions a day</p>
            </div>
            <figcaption className="text-xs text-muted-foreground mt-3">
              Sample. [Brackets] are numbers only you know; we never invent them.
            </figcaption>
          </figure>
        </div>
      </section>

      {showSticky && (
        <div data-bottom-bar className="fixed bottom-0 inset-x-0 z-50 bg-background/95 backdrop-blur border-t border-border px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground hidden sm:block">Free ATS score · no sign-up</p>
          <button type="button" onClick={pick} className="w-full sm:w-auto min-h-[44px] px-5 rounded-md bg-foreground text-background font-semibold">
            Check my resume, free
          </button>
        </div>
      )}
    </>
  );
}
