// /resume-checker/<role>: a resume checker landing page for one role (content: src/content/seo/roles.ts).
import { Navigate, useParams } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CheckerScanning, CheckerUpload, useCheckerUpload } from "@/components/paper/CheckerUpload";
import { Faq, RoleLinks, Section, WhatWeCheck, faqJsonLd } from "@/components/paper/CheckerSections";
import { roleBySlug } from "@/content/seo/roles";
import { softwareApplicationJsonLd } from "@/seo/schema";

export default function RoleChecker() {
  const { role: slug } = useParams();
  const page = roleBySlug(slug);
  const upload = useCheckerUpload();

  if (!page) return <Navigate to="/resume-checker" replace />;
  if (upload.processing) return <CheckerScanning />;

  const path = `/resume-checker/${page.slug}`;
  return (
    <div className="theme-paper min-h-screen">
      <SEOHead
        title={`${page.seoTitle} | HiResume`}
        description={page.description}
        path={path}
        keywords={`${page.role.toLowerCase()} resume checker, ${page.role.toLowerCase()} resume ATS, ${page.role.toLowerCase()} resume keywords, ${page.role.toLowerCase()} resume review`}
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Resume Checker", path: "/resume-checker" }, { name: page.role, path }]}
        jsonLd={[faqJsonLd(page.faq), softwareApplicationJsonLd()]}
      />
      <SiteHeader variant="paper" />

      <main>
        <section className="px-4 pt-28 sm:pt-32 pb-14">
          <div className="max-w-4xl mx-auto">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">Free resume check · {page.role}</p>
            <h1 className="text-[2.4rem] sm:text-6xl leading-[1.05] mb-6">
              {page.role} resume checker
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-3xl">{page.intro}</p>
            <CheckerUpload upload={upload} />
          </div>
        </section>

        <Section title={`Keywords recruiters search for in ${page.plural}' resumes`} kicker="What the ATS filters on" band>
          <p className="text-muted-foreground mb-6 max-w-3xl">
            Use the ones you genuinely have, inside your bullets, not only in a skills list. The check tells you which of the
            core terms for your exact target role your resume doesn't mention yet.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            {page.keywords.map((g) => (
              <div key={g.group}>
                <h3 className="font-semibold mb-2">{g.group}</h3>
                <ul className="flex flex-wrap gap-2">
                  {g.items.map((k) => (
                    <li key={k} className="text-sm rounded-full border border-border bg-card px-3 py-1">{k}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Before and after: two bullets" kicker="What a strong bullet looks like">
          <div className="space-y-6">
            {page.examples.map((e) => (
              <div key={e.before} className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-border bg-card p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Before</p>
                  <p className="line-through decoration-primary/60">{e.before}</p>
                </div>
                <div className="rounded-md border border-foreground/20 bg-card p-4">
                  <p className="text-xs uppercase tracking-wider text-primary mb-2">After</p>
                  <p>{e.after}</p>
                  <p className="font-hand text-primary text-lg mt-2">{e.why}</p>
                </div>
              </div>
            ))}
            <p className="text-sm text-muted-foreground">Text in [brackets] is a number only you know. HiResume never invents figures in your resume.</p>
          </div>
        </Section>

        <Section title={`Mistakes we see most in ${page.plural}' resumes`}>
          <ol className="space-y-3 list-decimal pl-5">
            {page.mistakes.map((m) => <li key={m} className="leading-relaxed">{m}</li>)}
          </ol>
          <div className="mt-8"><CheckerUpload upload={upload} label="Check my resume" /></div>
        </Section>

        <WhatWeCheck />
        <Faq items={page.faq} title={`${page.role} resume questions`} />
        <RoleLinks current={page.slug} />
      </main>

      <SiteFooter />
    </div>
  );
}
