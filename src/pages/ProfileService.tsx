// /linkedin-profile-makeover and /naukri-profile-optimization: the done-for-you profile service.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Faq, Section, faqJsonLd } from "@/components/paper/CheckerSections";
import { PlanCheckout, type CheckoutPlan } from "@/components/paper/PlanCheckout";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { SERVICE_PAGES, type ServicePage } from "@/content/seo/services";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { authUrlFor } from "@/lib/safe-redirect";
import { serviceJsonLd } from "@/seo/schema";

const STEPS = [
  { title: "Tell us the role", text: "Message us or pay online, then share your resume, profile links and the job you want." },
  { title: "We write it", text: "Our team rewrites each section and asks you about anything unclear. We agree the delivery date with you before we start." },
  { title: "It goes live", text: "You approve the text, and we agree with you how to put it on your profiles. Two rounds of changes are included." },
];

export default function ProfileService({ path }: { path: ServicePage["path"] }) {
  const page = SERVICE_PAGES.find((p) => p.path === path)!;
  const other = SERVICE_PAGES.find((p) => p.path !== path)!;
  const { pricing } = useCurrency();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<CheckoutPlan | null>(null);
  const price = pricing.PROFILE_OPTIMIZATION.display;
  const payOnline = () => (user ? setPlan("PROFILE_OPTIMIZATION") : navigate(authUrlFor("/pricing?buy=PROFILE_OPTIMIZATION")));

  const actions = (place: string) => (
    <div className="flex flex-wrap items-center gap-3">
      <WhatsAppLink message={page.whatsapp} place={place} className="bg-foreground text-background hover:bg-foreground/90">
        Message us on WhatsApp
      </WhatsAppLink>
      <button type="button" onClick={payOnline} className="min-h-[48px] px-5 rounded-md font-semibold border border-foreground/70 hover:bg-foreground hover:text-background transition-colors">
        Pay online: {price}
      </button>
    </div>
  );

  return (
    <div className="theme-paper min-h-screen">
      <SEOHead
        title={page.title}
        description={page.description}
        path={page.path}
        keywords={page.keywords}
        breadcrumbs={[{ name: "Home", path: "/" }, { name: page.crumb, path: page.path }]}
        jsonLd={[faqJsonLd(page.faq), serviceJsonLd({ name: page.crumb, description: page.description, path: page.path })]}
      />
      <SiteHeader variant="paper" />

      <main>
        <section className="px-4 pt-28 sm:pt-32 pb-14">
          <div className="max-w-4xl mx-auto">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground mb-3">{page.kicker}</p>
            <h1 className="text-[2.4rem] sm:text-6xl leading-[1.05] mb-6">{page.h1}</h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-3xl">{page.lead}</p>
            <p className="mb-5"><span className="font-display text-4xl">{price}</span> <span className="text-muted-foreground">one-time, for all your job profiles</span></p>
            {actions(`${page.path.slice(1)}-top`)}
            <p className="mt-4 text-sm text-muted-foreground">
              2 rounds of changes included. Full refund if we don't deliver. <Link className="underline underline-offset-2 hover:text-foreground" to="/refund-policy">Refund policy</Link>
            </p>
          </div>
        </section>

        <Section title="What we rewrite" band>
          <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {page.included.map((i) => (
              <div key={i.title}>
                <h3 className="font-semibold mb-1.5">{i.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{i.text}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Before and after" kicker="Samples, not real customers">
          <div className="space-y-8">
            {page.sample.map((s) => (
              <div key={s.label} className="border-t-2 border-foreground pt-5">
                <h3 className="font-semibold mb-3">{s.label}</h3>
                <p className="text-muted-foreground line-through decoration-primary/70 mb-2">{s.before}</p>
                <p className="text-lg mb-3">{s.after}</p>
                <p className="text-sm text-muted-foreground">{s.why}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="How it works" band>
          <ol className="grid gap-8 md:grid-cols-3 list-none p-0 m-0">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <p className="font-display text-xl text-primary mb-1" aria-hidden>{i + 1}</p>
                <h3 className="font-semibold mb-1.5">{s.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title={page.guideTitle} kicker="Free, do it yourself">
          <dl className="divide-y divide-border border-y border-border">
            {page.guide.map((g) => (
              <div key={g.title} className="grid gap-2 py-4 sm:grid-cols-[220px_1fr]">
                <dt className="font-semibold">{g.title}</dt>
                <dd className="text-muted-foreground leading-relaxed">{g.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            Start with your resume: <Link className="underline underline-offset-2" to="/resume-checker">check it free</Link>. See also{" "}
            <Link className="underline underline-offset-2" to={other.path}>{other.crumb}</Link> and{" "}
            <Link className="underline underline-offset-2" to="/blog/resume-keywords-optimization">how to find the right keywords</Link>.
          </p>
        </Section>

        <Faq items={page.faq} />

        <section className="px-4 pb-20">
          <div className="max-w-4xl mx-auto border-t-2 border-foreground pt-8">
            <h2 className="text-3xl mb-5">Tell us the role you want</h2>
            {actions(`${page.path.slice(1)}-bottom`)}
          </div>
        </section>
      </main>

      <SiteFooter />
      <PlanCheckout plan={plan} onClose={() => setPlan(null)} />
    </div>
  );
}
