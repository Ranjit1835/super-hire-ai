// Pricing, recruiter's-desk direction (owner, 2026-11-30). Pricing v2: .99 USD prices for the global
// site, an India price set, Pro as a 30-day pass that never auto-renews, and done-for-you services.
import { useNavigate, useSearchParams } from "react-router-dom";
import { Globe } from "lucide-react";
import { SEOHead } from "@/components/SEOHead";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/hooks/useCurrency";
import { PRICING } from "@/config/pricing";
import { PriceList } from "@/components/paper/PriceList";
import { CHECKOUT_PLANS, type CheckoutPlan } from "@/components/paper/PlanCheckout";
import "@/styles/paper.css";

export default function Pricing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const [params] = useSearchParams();
  // Coming back from sign-in with ?buy=PLAN opens that plan's checkout.
  const buy = params.get("buy");
  const initialPlan = user && buy && (CHECKOUT_PLANS as string[]).includes(buy) ? (buy as CheckoutPlan) : null;

  return (
    <div className="theme-paper min-h-screen">
      <SEOHead
        title="Pricing - Free ATS Check, Resume Fix, Pro & Done-for-you | HiResume"
        description={`HiResume pricing: free ATS resume check. Resume Fix ${PRICING.USD.RESUME_FIX.display} (${PRICING.INR.RESUME_FIX.display} in India), Pro ${PRICING.USD.PRO_MONTH.display} for 30 days, job profile optimization and done-for-you applications. Nothing auto-renews.`}
        path="/pricing"
        keywords="HiResume pricing, resume checker pricing, ATS checker cost, AI resume fix price, done for you job applications"
        breadcrumbs={[{ name: "Home", path: "/" }, { name: "Pricing", path: "/pricing" }]}
      />
      <SiteHeader variant="paper" />

      <main className="px-4 pt-28 sm:pt-32 pb-20">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
            <h1 className="font-display text-5xl sm:text-6xl tracking-tight">Pricing</h1>
            <button
              type="button"
              onClick={() => setCurrency(currency === "INR" ? "USD" : "INR")}
              className="inline-flex items-center gap-1.5 min-h-[44px] text-sm text-muted-foreground hover:text-foreground border border-border rounded-full px-4"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden />
              {currency === "INR" ? "Show prices in USD" : "Show prices in INR"}
            </button>
          </div>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl">
            The check is free. Pay only for what you use: a one-time fix, a 30-day Pro pass while you're
            applying, or let our team do the profiles and applications for you.
          </p>

          <PriceList onCheckResume={() => navigate("/")} initialPlan={initialPlan} />

          <section className="mt-16 grid gap-8 sm:grid-cols-2" aria-label="About payments">
            <div>
              <h2 className="font-display text-2xl mb-2">Nothing renews by itself</h2>
              <p className="text-muted-foreground leading-relaxed">Pro and the done-for-you services run for 30 days. If you want another 30, you buy again; buying while active adds the days to the end.</p>
            </div>
            <div>
              <h2 className="font-display text-2xl mb-2">Cards, UPI and wallets</h2>
              <p className="text-muted-foreground leading-relaxed">
                Payments go through Razorpay: cards (international too), UPI, net banking and wallets.
              </p>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
