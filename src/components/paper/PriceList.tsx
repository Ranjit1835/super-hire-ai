// The price list (landing and /pricing), recruiter's-desk style: rows, not cards. Prices come from
// src/config/pricing.ts in the visitor's currency.
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { authUrlFor } from "@/lib/safe-redirect";
import { PlanCheckout, type CheckoutPlan } from "./PlanCheckout";

interface Row {
  name: string;
  note?: string;
  desc: string;
  price: string;
  per?: string;
  action: { label: string; run: () => void };
  featured?: boolean;
}

function PriceRow({ row }: { row: Row }) {
  return (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 py-5 border-b border-border ${row.featured ? "bg-card -mx-4 px-4 sm:-mx-5 sm:px-5" : ""}`}>
      <div className="flex-[1_1_320px] min-w-0">
        <h3 className="font-display text-2xl leading-tight">
          {row.name}
          {row.note && <span className="font-hand text-primary text-xl ml-2">← {row.note}</span>}
        </h3>
        <p className="text-muted-foreground mt-1">{row.desc}</p>
      </div>
      <div className="flex items-center gap-4">
        <p className="font-display text-3xl whitespace-nowrap">
          {row.price}{row.per && <span className="text-base text-muted-foreground"> {row.per}</span>}
        </p>
        <button
          type="button"
          onClick={row.action.run}
          className={`min-h-[44px] px-4 rounded-md text-sm font-semibold whitespace-nowrap transition-colors ${
            row.featured ? "bg-foreground text-background hover:bg-foreground/90" : "border border-foreground/70 hover:bg-foreground hover:text-background"
          }`}
        >
          {row.action.label}
        </button>
      </div>
    </div>
  );
}

export function PriceList({ onCheckResume, initialPlan = null }: { onCheckResume: () => void; initialPlan?: CheckoutPlan | null }) {
  const { pricing, currency } = useCurrency();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [plan, setPlan] = useState<CheckoutPlan | null>(initialPlan);
  const buy = (p: CheckoutPlan) => (user ? setPlan(p) : navigate(authUrlFor(`/pricing?buy=${p}`)));

  const self: Row[] = [
    { name: "ATS Check", desc: "Score, 10 ATS checks, your biggest issue quoted, one bullet rewritten.", price: "Free", action: { label: "Check my resume", run: onCheckResume } },
    { name: "Resume Fix", desc: `The whole resume rewritten with your facts, in 5 ATS-safe templates. No sign-up needed.${pricing.RESUME_FIX_STUDENT.amount < pricing.RESUME_FIX.amount ? ` Student or fresher resume? ${pricing.RESUME_FIX_STUDENT.display}, applied automatically.` : ""}`, price: pricing.RESUME_FIX.display, action: { label: "Check, then fix", run: onCheckResume } },
    { name: "Pro", note: "best value while you're applying", featured: true,
      desc: `Unlimited fixes, Resume Studio and 10 voice interviews a month. 30 days, doesn't auto-renew. Students ${pricing.PRO_STUDENT_MONTH.display}.`,
      price: pricing.PRO_MONTH.display, per: "/ 30 days", action: { label: "Go Pro", run: () => buy("PRO_MONTH") } },
    { name: "Resume Studio", desc: `Edit your resume by chatting with AI. ${pricing.STUDIO_WEEKLY.display} for 30 days, ${pricing.STUDIO_YEARLY.display} for 90 days.`,
      price: pricing.STUDIO_SINGLE.display, per: "/ 7 days", action: { label: "Open Studio", run: () => navigate("/studio") } },
    { name: "Mock interviews", desc: "5 AI voice interviews on your own resume, each with a scored report.",
      price: pricing.INTERVIEW_PACK_5.display, action: { label: "Buy 5", run: () => buy("INTERVIEW_PACK_5") } },
  ];
  const team: Row[] = [
    { name: "Job profile optimization", desc: `${currency === "INR" ? "LinkedIn, Naukri and Indeed" : "LinkedIn and Indeed"} profiles rewritten by our team to match your resume. One-time.`,
      price: pricing.PROFILE_OPTIMIZATION.display, action: { label: "See what's included", run: () => navigate("/linkedin-profile-makeover") } },
    { name: "Profiles + we apply for you",
      desc: `We pick relevant jobs and apply by hand: about 60 applications (${pricing.AUTO_APPLY_STARTER.display}) or about 150 (${pricing.AUTO_APPLY_PRO.display}) in 30 days.`,
      price: pricing.AUTO_APPLY_STARTER.display, per: "/ 30 days", action: { label: "Start", run: () => buy("AUTO_APPLY_STARTER") } },
  ];

  return (
    <div>
      <p className="text-muted-foreground mb-6">
        Prices in {currency === "INR" ? "Indian rupees" : "US dollars"} for where you are. One-time payments: nothing renews on its own.
      </p>
      <div className="border-t-2 border-foreground">{self.map((r) => <PriceRow key={r.name} row={r} />)}</div>

      <h3 className="font-display text-3xl mt-14 mb-2">Done by our team</h3>
      <div className="border-t-2 border-foreground">{team.map((r) => <PriceRow key={r.name} row={r} />)}</div>
      <p className="text-sm text-muted-foreground mt-3">
        Want about 150 applications? <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => buy("AUTO_APPLY_PRO")}>Choose the larger plan ({pricing.AUTO_APPLY_PRO.display})</button>.
        {" "}Students: <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => buy("PRO_STUDENT_MONTH")}>Student Pro ({pricing.PRO_STUDENT_MONTH.display})</button>.
      </p>

      <div className="mt-12 border-t border-border pt-6">
        <p className="text-lg">
          Know someone job hunting?{" "}
          <Link to={user ? "/dashboard#referral" : authUrlFor("/dashboard")} className="text-primary font-semibold underline underline-offset-4">
            Share your link and earn 25%
          </Link>{" "}
          of what they buy in their first year.
        </p>
        <p className="text-sm text-muted-foreground mt-1">10% on done-for-you services. Paid by UPI or PayPal once you reach ₹500 / $10.</p>
      </div>

      <PlanCheckout plan={plan} onClose={() => setPlan(null)} />
    </div>
  );
}
