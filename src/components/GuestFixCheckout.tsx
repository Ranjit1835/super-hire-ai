// Resume Fix without an account: an email for the receipt, Razorpay, then straight to the fix. The
// guest token in the URL is what proves the purchase; the email lets support find it if the link is lost.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from "@/hooks/useCurrency";
import { fixPrice } from "@/config/pricing";
import { loadRazorpay, rememberGuestFix } from "@/lib/razorpay";
import { countStep } from "@/lib/visitor-stats";
import { PolicyNote } from "@/components/PolicyNote";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guestToken: string;
  resumeType?: string | null;
}

async function post(fn: string, body: unknown) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || "Something went wrong");
  return data;
}

export default function GuestFixCheckout({ open, onOpenChange, guestToken, resumeType }: Props) {
  const { currency, pricing } = useCurrency();
  // Student / fresher resumes pay the student price; the server charges the same.
  const price = fixPrice(pricing, resumeType).display;
  const { toast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const valid = EMAIL.test(email.trim());

  const goToFix = () => {
    rememberGuestFix(guestToken);
    onOpenChange(false);
    navigate(`/fix/guest/${guestToken}`);
  };

  const pay = async () => {
    if (!valid) return;
    setLoading(true);
    try {
      const order = await post("create-payment-order", { guestToken, email: email.trim(), paymentType: "RESUME_FIX", currency });
      if (order.alreadyUnlocked) return goToFix();
      await loadRazorpay();
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "HiResume",
        description: "Resume Fix",
        order_id: order.orderId,
        prefill: { email: order.email },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            await post("verify-payment", { ...r, guestToken });
            toast({ title: "Payment successful", description: "Generating your fixed resume." });
            goToFix();
          } catch (e) {
            // The webhook can still deliver it; the fix page will retry.
            toast({ title: "Payment received, still confirming", description: (e as Error).message });
            goToFix();
          } finally {
            setLoading(false);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
        theme: { color: "#B42D1B" },
      });
      rzp.on("payment.failed", (resp: { error?: { description?: string } }) => {
        toast({ title: "Payment failed", description: resp.error?.description || "Please try again", variant: "destructive" });
        setLoading(false);
      });
      rzp.open();
      countStep("checkout_opened", "RESUME_FIX_GUEST");
    } catch (e) {
      toast({ title: "Payment error", description: (e as Error).message, variant: "destructive" });
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Fix my resume: {price}</DialogTitle>
          <DialogDescription>One-time payment. No account needed.</DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {["Every bullet rewritten for your target role", "Missing keywords added where they're true", "A few quick questions to add facts only you know", "Cover letter for the job, included", "Download as PDF (5 templates) and Word, editable"].map((t) => (
            <li key={t} className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />{t}</li>
          ))}
        </ul>
        <div className="space-y-2 mt-2">
          <Label htmlFor="guest-email">Email for your receipt</Label>
          <Input id="guest-email" type="email" autoComplete="email" placeholder="you@example.com"
            value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && pay()} />
          <p className="text-xs text-muted-foreground">We use it only for the receipt and to help you if you lose the link.</p>
        </div>
        <Button className="w-full mt-2" disabled={!valid || loading} onClick={pay}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Lock className="h-4 w-4 mr-2" />}
          Pay {price}
        </Button>
        <PolicyNote />
      </DialogContent>
    </Dialog>
  );
}
