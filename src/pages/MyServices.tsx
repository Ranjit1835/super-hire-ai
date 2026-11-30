// Done-for-you orders: after paying, the buyer tells us what to target here. We never ask for
// passwords in this form; for applying on their behalf we set up access with them directly.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  SERVICE_LABEL, SERVICE_STATUS_LABEL, type ServiceIntake, type ServiceOrderRow,
} from "@/integrations/supabase/extended-types";

const FIELDS: { key: keyof ServiceIntake; label: string; hint?: string; long?: boolean; required?: boolean }[] = [
  { key: "targetRoles", label: "Roles you want", hint: "e.g. Backend Engineer, Java Developer", required: true },
  { key: "locations", label: "Where", hint: "Cities or countries, and whether remote is fine", required: true },
  { key: "experienceYears", label: "Years of experience", required: true },
  { key: "linkedinUrl", label: "LinkedIn profile URL", required: true },
  { key: "otherProfiles", label: "Naukri / Indeed profile links (if any)" },
  { key: "contact", label: "WhatsApp or phone number", hint: "We'll message you to set up anything we need. We never ask for passwords here.", required: true },
  { key: "notes", label: "Anything else", hint: "Companies to avoid, salary range, notice period…", long: true },
];

// service_orders isn't in the generated Supabase types yet.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const orders = () => (supabase as any).from("service_orders");

function IntakeForm({ order, onSaved }: { order: ServiceOrderRow; onSaved: () => void }) {
  const { toast } = useToast();
  const [values, setValues] = useState<Partial<ServiceIntake>>(order.intake ?? {});
  const [saving, setSaving] = useState(false);
  const missing = FIELDS.filter((f) => f.required && !values[f.key]?.trim());

  const save = async () => {
    setSaving(true);
    const { error } = await orders().update({ intake: values }).eq("id", order.id);
    setSaving(false);
    if (error) toast({ title: "Couldn't save", description: error.message, variant: "destructive" });
    else { toast({ title: "Thanks, we're on it", description: "We'll reach out on the contact you gave." }); onSaved(); }
  };

  return (
    <form className="grid gap-4 mt-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {FIELDS.map((f) => {
        const id = `${order.id}-${f.key}`;
        const props = { id, value: values[f.key] ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [f.key]: e.target.value })) };
        return (
          <div key={f.key} className="grid gap-1.5">
            <Label htmlFor={id}>{f.label}{f.required && " *"}</Label>
            {f.long ? <Textarea rows={3} {...props} /> : <Input {...props} />}
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        );
      })}
      <Button type="submit" disabled={saving || missing.length > 0} className="justify-self-start">
        {order.intake ? "Update details" : "Send details"}
      </Button>
    </form>
  );
}

export default function MyServices() {
  const { user } = useAuth();
  const [rows, setRows] = useState<ServiceOrderRow[] | null>(null);

  const load = async () => {
    if (!user) return;
    const { data } = await orders().select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setRows((data as ServiceOrderRow[]) ?? []);
  };
  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="container max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold mb-2">Done-for-you services</h1>
      <p className="text-muted-foreground mb-8">Tell us what to aim for. Our team starts once your details are in.</p>
      {rows === null ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground">No orders yet. <Link to="/pricing" className="underline underline-offset-2">See the services</Link>.</p>
      ) : (
        <ul className="space-y-6 list-none p-0">
          {rows.map((o) => (
            <li key={o.id} className="rounded-xl border border-border p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold text-lg">{SERVICE_LABEL[o.service_type]}</h2>
                <Badge variant="secondary">{SERVICE_STATUS_LABEL[o.status]}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Ordered {new Date(o.created_at).toLocaleDateString()}
                {o.period_end && ` · runs until ${new Date(o.period_end).toLocaleDateString()}`}
              </p>
              {o.admin_note && <p className="mt-3 text-sm rounded-lg bg-muted/20 p-3">{o.admin_note}</p>}
              {(o.status === "awaiting_intake" || o.status === "in_progress") && <IntakeForm order={o} onSaved={load} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
