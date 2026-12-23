// Checkout for the signed-in products on the price list: Pro (30-day pass), Student Pro, the
// interview pack and the done-for-you services. Resume Fix has its own flows (report page, guest
// checkout) and Studio passes are bought inside Studio.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from "@/hooks/useCurrency";
import { loadRazorpay } from "@/lib/razorpay";
import { countStep } from "@/lib/visitor-stats";
import { PolicyNote } from "@/components/PolicyNote";

export type CheckoutPlan =
  | "PRO_MONTH" | "PRO_STUDENT_MONTH" | "INTERVIEW_PACK_5"
  | "PROFILE_OPTIMIZATION" | "AUTO_APPLY_STARTER" | "AUTO_APPLY_PRO";

export const CHECKOUT_PLANS: CheckoutPlan[] = [
  "PRO_MONTH", "PRO_STUDENT_MONTH", "INTERVIEW_PACK_5", "PROFILE_OPTIMIZATION", "AUTO_APPLY_STARTER", "AUTO_APPLY_PRO",
];

export const PLAN_COPY: Record<CheckoutPlan, { name: string; period: string; points: string[]; after: string }> = {
  PRO_MONTH: {
    name: "Pro", period: "30 days, doesn't renew",
    points: ["Unlimited Resume Fix", "Resume Studio, the AI editor", "10 voice interviews a month"],
    after: "/dashboard",
  },
  PRO_STUDENT_MONTH: {
    name: "Student Pro", period: "30 days, doesn't renew",
    points: ["Everything in Pro", "For student and fresher resumes"],
    after: "/dashboard",
  },
  INTERVIEW_PACK_5: {
    name: "5 voice interviews", period: "one-time",
    points: ["Five AI voice interviews", "Questions on your own resume", "A scored report after each"],
    after: "/voice-interview",
  },
  PROFILE_OPTIMIZATION: {
    name: "Job profile optimization", period: "one-time",
    points: ["Your job profiles rewritten by our team", "Matched to your resume and target role", "You fill a short form after paying"],
    after: "/services",
  },
  AUTO_APPLY_STARTER: {
    name: "Profiles + we apply (Starter)", period: "30 days",
    points: ["Profile optimization included", "About 60 hand-picked applications", "A list of every job we applied to"],
    after: "/services",
  },
  AUTO_APPLY_PRO: {
    name: "Profiles + we apply (Pro)", period: "30 days",
    points: ["Profile optimization included", "About 150 hand-picked applications", "A list of every job we applied to"],
    after: "/services",
  },
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export function PlanCheckout({ plan, onClose }: { plan: CheckoutPlan | null; onClose: () => void }) {
  const { user } = useAuth();
  const { currency, pricing } = useCurrency();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const copy = plan ? PLAN_COPY[plan] : null;

  const call = async (fn: string, body: unknown, token: string) => {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${fn}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Something went wrong");
    return data;
  };

  const pay = async () => {
    if (!plan || !copy) return;
    setLoading(true);
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      if (!token) throw new Error("Please sign in to continue");
      const order = await call("create-payment-order", { paymentType: plan, currency }, token);
      if (order.alreadyUnlocked) { onClose(); navigate(copy.after); return; }
      await loadRazorpay();
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "HiResume",
        description: copy.name,
        order_id: order.orderId,
        prefill: { email: user?.email ?? "" },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            await call("verify-payment", r, token);
            toast({ title: "Payment successful", description: `${copy.name} is active.` });
          } catch (e) {
            toast({ title: "Payment received, still confirming", description: (e as Error).message });
          } finally {
            setLoading(false);
            onClose();
            navigate(copy.after);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
        theme: { color: "#1D1B17" },
      });
      rzp.on("payment.failed", (resp: { error?: { description?: string } }) => {
        toast({ title: "Payment failed", description: resp.error?.description || "Please try again", variant: "destructive" });
        setLoading(false);
      });
      rzp.open();
      countStep("checkout_opened", plan);
    } catch (e) {
      toast({ title: "Payment error", description: (e as Error).message, variant: "destructive" });
      setLoading(false);
    }
  };

  return (
    <Dialog open={!!plan} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        {plan && copy && (
          <>
            <DialogHeader>
              <DialogTitle>{copy.name}: {pricing[plan].display}</DialogTitle>
              <DialogDescription>{copy.period}. Paid securely through Razorpay.</DialogDescription>
            </DialogHeader>
            <ul className="space-y-2 text-sm">
              {copy.points.map((t) => (
                <li key={t} className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />{t}</li>
              ))}
            </ul>
            <Button className="w-full mt-2" disabled={loading} onClick={pay}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Lock className="h-4 w-4 mr-2" />}
              Pay {pricing[plan].display}
            </Button>
            <PolicyNote />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
