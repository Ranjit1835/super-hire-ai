// Dashboard referral panel: your link, the programme terms, what you've earned and a payout request.
// Earnings are read straight from referral_commissions / referral_payouts (RLS: your own rows only).
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Check, Gift } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { formatPrice, type Currency } from "@/config/pricing";
import { MIN_PAYOUT, referralLink } from "@/lib/referral";

interface Commission { currency: Currency; amount: number; status: "held" | "requested" | "paid" | "reversed"; available_at: string }
interface Payout { id: string; currency: Currency; amount: number; method: string; status: string; created_at: string; admin_note: string | null }

// These tables aren't in the generated Supabase types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function summarise(rows: Commission[], now = Date.now()) {
  const empty = () => ({ waiting: 0, available: 0, requested: 0, paid: 0 });
  const out: Record<Currency, ReturnType<typeof empty>> = { INR: empty(), USD: empty() };
  for (const r of rows) {
    const b = out[r.currency];
    if (!b) continue;
    if (r.status === "held") {
      if (new Date(r.available_at).getTime() <= now) b.available += r.amount;
      else b.waiting += r.amount;
    } else if (r.status === "requested") b.requested += r.amount;
    else if (r.status === "paid") b.paid += r.amount;
  }
  return out;
}

export function ReferralWidget() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [code, setCode] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [rows, setRows] = useState<Commission[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [copied, setCopied] = useState(false);
  const [method, setMethod] = useState<"upi" | "paypal">("upi");
  const [dest, setDest] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user) return;
    const [info, comm, pay] = await Promise.all([
      supabase.functions.invoke("referral", { body: { action: "info" } }),
      db.from("referral_commissions").select("currency, amount, status, available_at").eq("referrer_user_id", user.id),
      db.from("referral_payouts").select("id, currency, amount, method, status, created_at, admin_note").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    if (info.data) { setCode(info.data.referral_code); setCount(info.data.referred_count ?? 0); }
    setRows((comm.data as Commission[]) ?? []);
    setPayouts((pay.data as Payout[]) ?? []);
  };
  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => summarise(rows), [rows]);
  const link = code ? referralLink(code) : "";
  const payable = (["INR", "USD"] as Currency[]).find((c) => totals[c].available >= MIN_PAYOUT[c]);

  const copy = () => {
    void navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const requestPayout = async () => {
    if (!payable) return;
    setBusy(true);
    const { error } = await db.rpc("request_referral_payout", { p_currency: payable, p_method: method, p_destination: dest });
    setBusy(false);
    if (error) toast({ title: "Couldn't request payout", description: error.message, variant: "destructive" });
    else { toast({ title: "Payout requested", description: "We'll send it and mark it paid here." }); setDest(""); void load(); }
  };

  return (
    <Card id="referral" className="glass scroll-mt-24">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Gift className="h-4 w-4 text-primary" /> Refer friends, earn 25%</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 text-sm">
        <p className="text-muted-foreground">
          Share your link. You earn 25% of everything a friend you refer buys in their first 12 months (10% on done-for-you
          services). Each earning is held 30 days, then you can ask for a payout once it reaches ₹500 or $10: UPI in India,
          PayPal elsewhere.
        </p>

        <div className="flex gap-2">
          <Input readOnly value={link || "Loading…"} aria-label="Your referral link" className="font-mono text-xs" />
          <Button type="button" variant="outline" onClick={copy} disabled={!link} aria-label="Copy referral link">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div><dt className="text-muted-foreground">Friends referred</dt><dd className="text-lg font-semibold">{count}</dd></div>
          {(["INR", "USD"] as Currency[]).filter((c) => c === "INR" || rows.some((r) => r.currency === c)).flatMap((c) => [
            <div key={`${c}-w`}><dt className="text-muted-foreground">Held ({c})</dt><dd className="text-lg font-semibold">{formatPrice(totals[c].waiting, c)}</dd></div>,
            <div key={`${c}-a`}><dt className="text-muted-foreground">Available ({c})</dt><dd className="text-lg font-semibold">{formatPrice(totals[c].available, c)}</dd></div>,
            <div key={`${c}-p`}><dt className="text-muted-foreground">Paid ({c})</dt><dd className="text-lg font-semibold">{formatPrice(totals[c].paid, c)}</dd></div>,
          ])}
        </dl>

        {payable ? (
          <form className="grid gap-3 sm:grid-cols-[auto_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); void requestPayout(); }}>
            <div className="grid gap-1">
              <Label htmlFor="payout-method">Pay me by</Label>
              <select id="payout-method" value={method} onChange={(e) => setMethod(e.target.value as "upi" | "paypal")} className="h-10 rounded-md border border-border bg-background px-3">
                <option value="upi">UPI</option>
                <option value="paypal">PayPal</option>
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="payout-dest">{method === "upi" ? "UPI ID" : "PayPal email"}</Label>
              <Input id="payout-dest" value={dest} onChange={(e) => setDest(e.target.value)} placeholder={method === "upi" ? "name@bank" : "you@example.com"} />
            </div>
            <Button type="submit" disabled={busy || dest.trim().length < 3}>Request {formatPrice(totals[payable].available, payable)}</Button>
          </form>
        ) : (
          <p className="text-muted-foreground">Payouts open once your available balance reaches ₹500 or $10.</p>
        )}

        {payouts.length > 0 && (
          <ul className="space-y-1">
            {payouts.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 border-t border-border/40 pt-2">
                <span>{new Date(p.created_at).toLocaleDateString()} · {formatPrice(p.amount, p.currency)} by {p.method.toUpperCase()}</span>
                <span className="text-muted-foreground">{p.status === "requested" ? "Requested" : p.status === "paid" ? "Paid" : "Not paid"}{p.admin_note ? ` · ${p.admin_note}` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
