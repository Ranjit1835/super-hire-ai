// Owner's queue for done-for-you orders. Reads go through RLS (is_super_admin, MFA-verified); status
// changes through b2c_update_service_order. Anyone else sees an empty list and can change nothing.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  SERVICE_LABEL, SERVICE_STATUS_LABEL, type ServiceOrderRow, type ServiceStatus,
} from "@/integrations/supabase/extended-types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const STATUSES = Object.keys(SERVICE_STATUS_LABEL) as ServiceStatus[];

function OrderCard({ o, onChanged }: { o: ServiceOrderRow; onChanged: () => void }) {
  const { toast } = useToast();
  const [status, setStatus] = useState<ServiceStatus>(o.status);
  const [note, setNote] = useState(o.admin_note ?? "");
  const save = async () => {
    const { error } = await db.rpc("b2c_update_service_order", { p_id: o.id, p_status: status, p_note: note || null });
    if (error) toast({ title: "Not saved", description: error.message, variant: "destructive" });
    else { toast({ title: "Saved" }); onChanged(); }
  };
  return (
    <li className="rounded-xl border border-border p-5 space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="font-semibold">{SERVICE_LABEL[o.service_type]}</h2>
        <span className="text-sm text-muted-foreground">{new Date(o.created_at).toLocaleString()}</span>
      </div>
      {o.intake ? (
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
          {Object.entries(o.intake).map(([k, v]) => (
            <div key={k}><dt className="text-muted-foreground inline">{k}: </dt><dd className="inline break-words">{String(v)}</dd></div>
          ))}
        </dl>
      ) : <p className="text-sm text-muted-foreground">Waiting for the buyer's details.</p>}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="grid gap-1">
          <Label htmlFor={`st-${o.id}`}>Status</Label>
          <select id={`st-${o.id}`} value={status} onChange={(e) => setStatus(e.target.value as ServiceStatus)} className="h-10 rounded-md border border-border bg-background px-3 text-sm">
            {STATUSES.map((s) => <option key={s} value={s}>{SERVICE_STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div className="grid gap-1 flex-1 min-w-[220px]">
          <Label htmlFor={`note-${o.id}`}>Note to the buyer</Label>
          <Textarea id={`note-${o.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <Button onClick={save}>Save</Button>
      </div>
    </li>
  );
}

export default function AdminServiceOrders() {
  const [rows, setRows] = useState<ServiceOrderRow[] | null>(null);
  const load = async () => {
    const { data } = await db.from("service_orders").select("*").order("created_at", { ascending: false }).limit(200);
    setRows((data as ServiceOrderRow[]) ?? []);
  };
  useEffect(() => { void load(); }, []);

  return (
    <main className="container max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold mb-6">Service orders</h1>
      {rows === null ? <p className="text-muted-foreground">Loading…</p>
        : rows.length === 0 ? <p className="text-muted-foreground">No orders (or you're not signed in as super admin with MFA).</p>
        : <ul className="space-y-4 list-none p-0">{rows.map((o) => <OrderCard key={o.id} o={o} onChanged={load} />)}</ul>}
    </main>
  );
}
