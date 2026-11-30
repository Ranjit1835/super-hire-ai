// Owner's referral payout queue: send the money by UPI / PayPal yourself, then mark it paid here.
// Rejecting a request puts its commissions back into the referrer's balance.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPrice, type Currency } from "@/config/pricing";

interface Payout { id: string; user_id: string; currency: Currency; amount: number; method: string; destination: string; status: string; created_at: string; admin_note: string | null }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

function Row({ p, onDone }: { p: Payout; onDone: () => void }) {
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const decide = async (paid: boolean) => {
    const { error } = await db.rpc("decide_referral_payout", { p_id: p.id, p_paid: paid, p_note: note || null });
    if (error) toast({ title: "Not saved", description: error.message, variant: "destructive" });
    else { toast({ title: paid ? "Marked paid" : "Rejected" }); onDone(); }
  };
  return (
    <li className="rounded-xl border border-border p-4 space-y-2">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-semibold">{formatPrice(p.amount, p.currency)} by {p.method.toUpperCase()} to <span className="font-mono">{p.destination}</span></p>
        <span className="text-sm text-muted-foreground">{new Date(p.created_at).toLocaleString()} · {p.status}</span>
      </div>
      {p.status === "requested" && (
        <div className="flex flex-wrap gap-2">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (e.g. UPI ref no.)" className="flex-1 min-w-[200px]" aria-label="Note" />
          <Button onClick={() => decide(true)}>Mark paid</Button>
          <Button variant="outline" onClick={() => decide(false)}>Reject</Button>
        </div>
      )}
      {p.admin_note && <p className="text-sm text-muted-foreground">{p.admin_note}</p>}
    </li>
  );
}

export default function AdminReferralPayouts() {
  const [rows, setRows] = useState<Payout[] | null>(null);
  const load = async () => {
    const { data } = await db.from("referral_payouts").select("*").order("created_at", { ascending: false }).limit(200);
    setRows((data as Payout[]) ?? []);
  };
  useEffect(() => { void load(); }, []);
  return (
    <main className="container max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold mb-6">Referral payouts</h1>
      {rows === null ? <p className="text-muted-foreground">Loading…</p>
        : rows.length === 0 ? <p className="text-muted-foreground">No payout requests (or you're not signed in as super admin with MFA).</p>
        : <ul className="space-y-3 list-none p-0">{rows.map((p) => <Row key={p.id} p={p} onDone={load} />)}</ul>}
    </main>
  );
}
