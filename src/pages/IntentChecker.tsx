// /resume-checker and /cv-checker: the general "resume checker" and "CV checker" landing pages.
// Same tool; the CV page speaks to readers in the UK, Ireland, Europe, the Gulf, Australia and
// New Zealand, who call it a CV and expect different conventions.
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CheckerScanning, CheckerUpload, useCheckerUpload } from "@/components/paper/CheckerUpload";
import { Faq, RoleLinks, Section, WhatWeCheck, faqJsonLd } from "@/components/paper/CheckerSections";
import { softwareApplicationJsonLd } from "@/seo/schema";

type Kind = "resume" | "cv" | "ats" | "job";

const COPY: Record<Kind, {
  path: string; title: string; description: string; keywords: string; crumb: string;
  kicker: string; h1: string; lead: string; norms: { title: string; rows: [string, string][] } | null;
  faq: { q: string; a: string }[];
  systems?: boolean;
  steps?: [string, string][];
}> = {
  job: {
    path: "/resume-job-match",
    title: "Match Your Resume to a Job Description, Free | HiResume",
    description: "Paste a job description and see which of its requirements your resume already shows and which are missing. Free, no sign-up. PDF or Word resume.",
    keywords: "resume job description match, match resume to job description, resume keyword scanner, compare resume to job description, tailor resume to job",
    crumb: "Resume and Job Match",
    kicker: "Free resume and job description match · no sign-up",
    h1: "Match your resume to the job description",
    lead: "Recruiters search applications for the words in their own job post. Upload your resume, paste the post, and see which requirements your resume already shows and which ones it never mentions.",
    norms: null,
    steps: [
      ["Upload your resume", "PDF or Word. You get your free score and report in about 15 seconds."],
      ["Paste the job description", "The box is in your report. Include the requirements section."],
      ["See what's missing", "Every requirement is listed as found or not found in your resume."],
      ["Fix it for that job", "Edit it yourself for free, or have the whole resume rewritten for that job. We never add a skill you don't have."],
    ],
    faq: [
      { q: "Is the job match free?", a: "Yes. You can compare one resume with up to five job posts without an account. You pay only if you want the resume rewritten." },
      { q: "How is the match score worked out?", a: "We list the skills, tools and qualifications the post asks for, then search your resume for each one. Required items count twice as much as nice-to-have ones. It's a guide, not the score an employer's own system will give you." },
      { q: "Do I need a 100% match?", a: "No. Few people have everything on the list. Make sure what you really have done is written in the same words the post uses." },
      { q: "Should I add every missing keyword?", a: "Only the ones that are true. If you add a skill you don't have, the interview is where it goes wrong." },
      { q: "Do you keep the job description?", a: "No. We keep the result, not the text you pasted, and it's deleted with your report. Reports checked without an account are deleted after 7 days." },
    ],
  },
  ats: {
    path: "/ats-checker",
    title: "Free ATS Resume Checker: Check Your ATS Score Instantly | HiResume",
    description: "Check your resume's ATS score free, no sign-up. See what applicant tracking software reads, which keywords you're missing and what to fix, line by line.",
    keywords: "ATS resume checker, ATS score checker, free ATS checker, ATS resume scan, check ATS score, resume ATS compatibility, applicant tracking system checker",
    crumb: "ATS Resume Checker",
    kicker: "Free ATS resume checker · no sign-up",
    h1: "Check your ATS resume score in about 15 seconds",
    lead: "Most employers run applications through an applicant tracking system before a person reads them. Upload your resume to see whether the ATS can read it, which keywords for your target role it can't find, and the exact lines to fix.",
    norms: null,
    systems: true,
    faq: [
      { q: "What is an ATS and why does it matter?", a: "An applicant tracking system is software companies use to collect applications and let recruiters search and filter them. If it can't read your resume properly, or your resume lacks the terms recruiters search for, you may not be shortlisted." },
      { q: "Is the ATS checker really free?", a: "Yes. The ATS score, checklist, biggest issue, missing keywords and one rewritten bullet need no account. A free account shows the full report. You pay only if you want the whole resume rewritten." },
      { q: "What resume format is best for ATS?", a: "A single-column PDF with standard headings (Experience, Education, Skills), no tables, text boxes or graphics, and contact details in the body rather than the page header." },
      { q: "How accurate is the ATS score?", a: "It's a guide to what to fix, combining checks computed from your text with an AI review against your target role. No tool can predict exactly how a particular employer's system or recruiter will rank you." },
      { q: "Can I check more than one resume?", a: "Yes. Tailor your resume for each application and check it each time; checks are free." },
    ],
  },
  resume: {
    path: "/resume-checker",
    title: "Free Resume Checker: ATS Score & Line-by-Line Review | HiResume",
    description: "Free AI resume checker. Get your ATS score, the exact lines that cost you interviews, missing keywords for your target role and one bullet rewritten. No sign-up.",
    keywords: "resume checker, free resume checker, resume review, resume score, ATS resume checker, AI resume review, resume scanner",
    crumb: "Resume Checker",
    kicker: "Free resume checker · no sign-up",
    h1: "Free resume checker that quotes your own lines back to you",
    lead: "Most resume checkers give you a score and a list of tips that could apply to anyone. HiResume reads your resume the way a recruiter for your target role would, quotes the exact lines that are costing you interviews and rewrites one of them, in about 15 seconds.",
    norms: null,
    faq: [
      { q: "Is the resume checker really free?", a: "Yes. The score, the ATS checklist, your biggest issue, missing keywords and one rewritten bullet need no account and no card. A free account shows every issue. You pay only if you want the whole resume rewritten." },
      { q: "What's the difference between a resume checker and an ATS checker?", a: "An ATS checker looks at whether software can read your resume and find the right keywords. A resume checker should also judge it the way a recruiter does. HiResume does both in one report." },
      { q: "Which file types work?", a: "PDF and Word (.docx). Scanned or photographed resumes have no text to read, for an ATS or for us." },
      { q: "Is my resume private?", a: "Your resume is used only to produce your report. Guest checks are deleted after 7 days unless you save them to an account. We don't sell data or use it to train our own AI models." },
      { q: "Does it work for any country?", a: "Yes. The check works out your target role and level and judges against that. It also flags things recruiters in the US, UK, Europe and the Gulf expect removed, such as date of birth or marital status." },
    ],
  },
  cv: {
    path: "/cv-checker",
    title: "Free CV Checker: ATS Score & CV Review in 15 Seconds | HiResume",
    description: "Free CV checker for the UK, Europe, the Gulf and Australia. See your ATS score, the lines in your CV that cost you interviews and the keywords you're missing.",
    keywords: "CV checker, free CV checker, CV review, CV score, ATS CV checker, check my CV, CV scanner UK",
    crumb: "CV Checker",
    kicker: "Free CV checker · no sign-up",
    h1: "Free CV checker: see what a recruiter marks on your CV",
    lead: "In the UK, Ireland, Europe, the Gulf, Australia and New Zealand it's a CV, and the same applicant tracking systems (Workday, Taleo, SuccessFactors, iCIMS) read it before a person does. Upload your CV for an ATS score, the exact lines holding it back and one of them rewritten.",
    norms: {
      title: "CV conventions by region",
      rows: [
        ["UK & Ireland", "Two pages is normal. No photo, date of birth or marital status. A short personal profile at the top. References 'available on request' is no longer needed."],
        ["Europe (e.g. Germany, Netherlands)", "Two pages. In Germany a photo and date of birth are still common but optional; elsewhere leave them out. Many employers accept English CVs for international roles."],
        ["UAE, Saudi Arabia, Qatar", "Two to three pages. Nationality, visa status and notice period are often expected. A photo is common. Licences (e.g. DHA, MOH) belong near the top."],
        ["Australia & New Zealand", "Two to three pages is accepted. Referees are often listed at the end. No photo or date of birth."],
      ],
    },
    faq: [
      { q: "CV or resume: is there a difference?", a: "In most of the world outside the US and Canada, 'CV' just means resume. (In academia, a CV is a longer, complete record.) Our checker reads both the same way." },
      { q: "Is the CV checker free?", a: "Yes. Your score, the ATS checklist, the biggest issue, missing keywords and one rewritten bullet need no account. You pay only if you want the full CV rewritten." },
      { q: "Will it tell me to remove my photo or date of birth?", a: "It flags personal details that recruiters in the UK, Europe and the US expect removed. For Gulf roles, where they're common, it mentions them only as a minor note." },
      { q: "What format should I upload?", a: "A PDF or a Word (.docx) file. Scanned or photographed CVs have no text to read." },
      { q: "Can I pay in pounds or euros?", a: "Prices are in US dollars outside India; your bank converts at checkout. Cards from any country work." },
    ],
  },
};

export default function IntentChecker({ kind }: { kind: Kind }) {
  const c = COPY[kind];
  const upload = useCheckerUpload();
  if (upload.processing) return <CheckerScanning />;

  return (
    <div className="theme-paper min-h-screen">
      <SEOHead
        title={c.title}
        description={c.description}
        path={c.path}
        keywords={c.keywords}
        breadcrumbs={[{ name: "Home", path: "/" }, { name: c.crumb, path: c.path }]}
        jsonLd={[faqJsonLd(c.faq), softwareApplicationJsonLd()]}
      />
      <SiteHeader variant="paper" />

      <main>
        <section className="px-4 pt-28 sm:pt-32 pb-14">
          <div className="max-w-4xl mx-auto">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">{c.kicker}</p>
            <h1 className="text-[2.4rem] sm:text-6xl leading-[1.05] mb-6">{c.h1}</h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-3xl">{c.lead}</p>
            <CheckerUpload upload={upload} label={kind === "cv" ? "Upload your CV" : "Upload your resume"} />
          </div>
        </section>

        {c.systems && (
          <section className="px-4 py-8 border-t border-border">
            <div className="max-w-4xl mx-auto">
              <p className="text-sm text-muted-foreground mb-3">Applicant tracking systems your resume may pass through</p>
              <ul className="flex flex-wrap gap-2">
                {["Workday", "Greenhouse", "Lever", "Taleo", "iCIMS", "SuccessFactors", "SmartRecruiters", "BambooHR", "Jobvite", "Bullhorn", "ADP", "Zoho Recruit"].map((n) => (
                  <li key={n} className="text-sm rounded-full border border-border bg-card px-3 py-1">{n}</li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {c.steps && (
          <Section title="How it works" kicker="Four steps">
            <ol className="divide-y divide-border border-y border-border">
              {c.steps.map(([title, text], i) => (
                <li key={title} className="grid gap-2 py-4 sm:grid-cols-[260px_1fr]">
                  <span className="font-semibold">{i + 1}. {title}</span>
                  <span className="text-muted-foreground leading-relaxed">{text}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        <WhatWeCheck />

        {c.norms && (
          <Section title={c.norms.title} kicker="Before you send it">
            <dl className="divide-y divide-border border-y border-border">
              {c.norms.rows.map(([k, v]) => (
                <div key={k} className="grid gap-2 py-4 sm:grid-cols-[220px_1fr]">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="text-muted-foreground leading-relaxed">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              More detail in our guides: <Link className="underline" to="/blog/uk-cv-format">UK CV format</Link>,{" "}
              <Link className="underline" to="/blog/uae-cv-format">UAE &amp; Gulf CV format</Link>,{" "}
              <Link className="underline" to="/blog/australian-resume-format">Australian resume format</Link>,{" "}
              <Link className="underline" to="/blog/german-cv-format">German CV (Lebenslauf)</Link>.
            </p>
          </Section>
        )}

        <Faq items={c.faq} />
        <RoleLinks />
      </main>

      <SiteFooter />
    </div>
  );
}
