// Shared sections for the checker landing pages. The "what we check" list is the real checklist
// the analysis runs (supabase/functions/_shared/resume-checks.ts) plus the AI review, so the page
// promises only what the report shows.
import { Link } from "react-router-dom";
import { ROLE_PAGES } from "@/content/seo/roles";

export const WHAT_WE_CHECK = [
  { title: "Can an ATS read it?", text: "Text extraction, standard section headings, dates, contact details and length: the things that make Workday, Greenhouse, Lever, iCIMS or Taleo misfile a resume." },
  { title: "Keywords for your target role", text: "We work out the role and level your resume is aimed at, then list the core skills and tools job descriptions for it ask for that your resume doesn't mention." },
  { title: "Impact in your bullets", text: "How many bullets show a number or an outcome, which ones only list duties, and weak phrases like \"responsible for\"." },
  { title: "The 6-second recruiter scan", text: "Whether a recruiter can tell your role, level and strongest proof point at a glance, written as the recruiter's own first impression." },
  { title: "Your lines, quoted", text: "Every issue quotes the exact line from your resume it's about, so you know what to change. Nothing generic." },
  { title: "One bullet rewritten, free", text: "We rewrite the bullet that will make the biggest difference, using only facts from your resume. Missing numbers become [placeholders] for you to fill in." },
];

export function Section({ title, kicker, children, band = false }: { title: string; kicker?: string; children: React.ReactNode; band?: boolean }) {
  return (
    <section className={`px-4 py-14 sm:py-16 ${band ? "bg-secondary border-y border-border" : ""}`}>
      <div className="max-w-4xl mx-auto">
        {kicker && <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-2">{kicker}</p>}
        <h2 className="text-3xl sm:text-4xl mb-8">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function WhatWeCheck() {
  return (
    <Section title="What the free check looks at" band>
      <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
        {WHAT_WE_CHECK.map((w) => (
          <div key={w.title}>
            <h3 className="font-semibold mb-1.5">{w.title}</h3>
            <p className="text-muted-foreground leading-relaxed">{w.text}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function Faq({ items, title = "Questions" }: { items: { q: string; a: string }[]; title?: string }) {
  return (
    <Section title={title}>
      <div className="divide-y divide-border border-y border-border">
        {items.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="cursor-pointer list-none flex justify-between gap-4 font-medium">
              {f.q}
              <span className="text-primary group-open:rotate-45 transition-transform" aria-hidden>+</span>
            </summary>
            <p className="mt-3 text-muted-foreground leading-relaxed">{f.a}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** Links to every role page (and the general checkers), for readers and for crawl paths. */
export function RoleLinks({ current }: { current?: string }) {
  return (
    <Section title="Resume checks by role" kicker="Find yours">
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {ROLE_PAGES.filter((r) => r.slug !== current).map((r) => (
          <li key={r.slug}>
            <Link to={`/resume-checker/${r.slug}`} className="text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">
              {r.role} resume checker
            </Link>
          </li>
        ))}
        <li><Link to="/cv-checker" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">CV checker (UK, Europe, Gulf, Australia)</Link></li>
        <li><Link to="/resume-job-match" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">Resume and job description match</Link></li>
        <li><Link to="/ats-checker" className="text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">ATS resume checker</Link></li>
      </ul>
    </Section>
  );
}
