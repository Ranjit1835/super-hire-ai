// /terms, /refund-policy and /contact. The refund rules are the owner's (2026-12-23): two revisions for
// done-for-you work, refunds only for non-delivery or a double charge. Keep them in step with the checkout.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { WHATSAPP_DISPLAY, whatsappLink } from "@/config/contact";
import { MIN_AGE, PRIVACY_EMAIL } from "@/lib/privacy";

const UPDATED = "23 December 2026";
const wa = <a className="underline underline-offset-2" href={whatsappLink("Hi HiResume, I have a question: ")} target="_blank" rel="noopener noreferrer">WhatsApp ({WHATSAPP_DISPLAY})</a>;

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="text-2xl mb-3">{title}</h2>
      <div className="space-y-3 text-muted-foreground leading-relaxed">{children}</div>
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return <ul className="list-disc pl-5 space-y-1.5">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;
}

function Terms() {
  return (
    <>
      <Block title="The service">
        <p>HiResume gives you AI resume analysis, resume rewriting and building, a chat-based resume editor and AI mock interviews. Our team also does job profile writing and job applications for you. Some features are free; others are paid.</p>
      </Block>
      <Block title="AI output and results">
        <List items={[
          "Scores, rewrites and interview feedback from the AI can contain mistakes. Review everything before you use it.",
          "We don't guarantee recruiter calls, shortlisting, interviews or jobs, whether the work is done by the AI or by our team.",
          "Only use claims that are true and that you can explain. Replace every [placeholder] with your real figure, or remove it.",
        ]} />
      </Block>
      <Block title="Your account">
        <p>You're responsible for your login and for what happens on your account. You must be {MIN_AGE} or older, or be enrolled by an institution that has the consent it needs.</p>
      </Block>
      <Block title="What you may not do">
        <p>Don't upload content you have no right to use, create false credentials, get around limits or payments, or try to break, overload, scrape or copy the service.</p>
      </Block>
      <Block title="Payments">
        <List items={[
          "Prices are shown before you pay. Payments are processed by Razorpay.",
          "Every purchase is one-time. Passes and 30-day plans end by themselves and never renew.",
          <>Refunds follow our <Link className="underline underline-offset-2" to="/refund-policy">refund policy</Link>.</>,
        ]} />
      </Block>
      <Block title="Done-for-you work">
        <p>We need correct details from you to do this work: your resume, target role and profile links. We agree the delivery date with you before we start. If your details arrive late, delivery moves by the same time. LinkedIn, Naukri and Indeed have their own rules, and we aren't affiliated with them.</p>
      </Block>
      <Block title="Your content and ours">
        <p>Your resumes and answers stay yours. You let us process them to provide the service, as our <Link className="underline underline-offset-2" to="/privacy">privacy notice</Link> explains. Our site, software and articles belong to HiResume.</p>
      </Block>
      <Block title="Availability and liability">
        <p>We can't promise the service will never be interrupted. If we withdraw something you've paid for, we refund the unused part. As far as the law allows, we aren't liable for indirect losses such as a missed job, and our total liability is limited to what you paid us in the 12 months before the claim. Nothing here limits your rights as a consumer.</p>
      </Block>
      <Block title="Ending and disputes">
        <p>You can delete your account at any time. We may suspend accounts that break these terms. These terms follow the laws of India.</p>
      </Block>
      <Block title="Questions"><p>Reach us on {wa}.</p></Block>
    </>
  );
}

function Refund() {
  return (
    <>
      <Block title="When you get a full refund">
        <List items={[
          "You paid and we didn't deliver: the work wasn't done by the date we agreed, or a feature you bought didn't unlock and we couldn't fix it.",
          "You were charged twice for the same purchase.",
        ]} />
        <p>If we withdraw a pass or plan you're still using, we refund the unused part.</p>
      </Block>
      <Block title="Done-for-you profile work">
        <p>Two rounds of revisions are included within 7 days of delivery. Once the work is delivered, it is non-refundable. We improve how recruiters find and read your profile, but we can't guarantee calls or a job.</p>
      </Block>
      <Block title="AI features">
        <p>A Resume Fix, resume build or interview that was generated is non-refundable, and so is a pass you've used. If the result has a problem, tell us and we'll try to put it right.</p>
      </Block>
      <Block title="How to ask">
        <p>Message us on {wa} with the email you paid with, and the payment ID or the date and amount. Approved refunds go back to your original payment method through Razorpay; your bank may take a few days to show it.</p>
      </Block>
      <Block title="Cancellations">
        <p>Nothing renews by itself, so there's nothing to cancel. Your rights under consumer law still apply.</p>
      </Block>
    </>
  );
}

function Contact() {
  return (
    <>
      <Block title="WhatsApp">
        <p>For orders, payments, refunds or help with your resume, message {WHATSAPP_DISPLAY}. If it's about a payment, include the email you paid with.</p>
        <WhatsAppLink message="Hi HiResume, I have a question: " place="contact" className="bg-foreground text-background hover:bg-foreground/90">Message us on WhatsApp</WhatsAppLink>
      </Block>
      <Block title="Privacy requests">
        <p>To see, correct or delete your data, write to <a className="underline underline-offset-2" href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>, or delete your account from the account page.</p>
      </Block>
      <Block title="Colleges">
        <p>For placement cells, use the enquiry form on the <Link className="underline underline-offset-2" to="/college-placement">college page</Link>.</p>
      </Block>
      <Block title="Before you message">
        <p>We never ask for your card number, UPI PIN or a one-time code. If someone does in our name, don't share it.</p>
      </Block>
    </>
  );
}

const PAGES = {
  terms: { path: "/terms", crumb: "Terms", h1: "Terms of service", title: "Terms of Service | HiResume", body: Terms, dated: true,
    description: "The terms for using HiResume: what the service does, AI output and results, payments, done-for-you work and your rights.",
    lead: "These terms cover your use of HiResume (hiresume.in). By using it, you agree to them." },
  refund: { path: "/refund-policy", crumb: "Refund policy", h1: "Refund policy", title: "Refund and Cancellation Policy | HiResume", body: Refund, dated: true,
    description: "When HiResume refunds a payment, how many revisions are included in done-for-you profile work, and how to ask for a refund.",
    lead: "If we don't deliver, you get your money back. Delivered work includes two rounds of revisions instead of a refund." },
  contact: { path: "/contact", crumb: "Contact", h1: "Contact us", title: "Contact HiResume: WhatsApp Support", body: Contact, dated: false,
    description: "Message HiResume on WhatsApp for help with an order, a payment, a refund or your resume, or write to us about your data.",
    lead: "The quickest way to reach us is WhatsApp." },
} as const;

export default function Policy({ kind }: { kind: keyof typeof PAGES }) {
  const p = PAGES[kind];
  return (
    <div className="theme-paper min-h-screen">
      <SEOHead title={p.title} description={p.description} path={p.path} breadcrumbs={[{ name: "Home", path: "/" }, { name: p.crumb, path: p.path }]} />
      <SiteHeader variant="paper" />
      <main className="max-w-3xl mx-auto px-4 pt-28 sm:pt-32 pb-20">
        <h1 className="text-4xl sm:text-5xl mb-4">{p.h1}</h1>
        {p.dated && <p className="text-sm text-muted-foreground mb-4">Last updated: {UPDATED}</p>}
        <p className="text-lg text-muted-foreground leading-relaxed">{p.lead}</p>
        <p.body />
      </main>
      <SiteFooter />
    </div>
  );
}
