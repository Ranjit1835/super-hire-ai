import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { maskEmail, nextLinkEmail } from "../_shared/fix-link.ts";
import { guestFixMail } from "../_shared/fix-mail.ts";
import { sendMail } from "../_shared/mailer.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const FAILED = "We couldn't send the email. Bookmark this page and try again later.";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { guestToken } = await req.json();
    if (typeof guestToken !== "string" || !UUID.test(guestToken)) return json({ error: "Report not found" }, 404);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: row } = await admin.from("guest_analyses")
      .select("id, guest_email, fix_paid_at, link_email_day, link_email_count").eq("session_token", guestToken).maybeSingle();
    if (!row) return json({ error: "Report not found" }, 404);
    if (!row.fix_paid_at) return json({ error: "Payment required" }, 402);
    if (!row.guest_email) return json({ error: "There's no email saved with this purchase. Bookmark this page instead." }, 400);

    const today = new Date().toISOString().slice(0, 10);
    const count = nextLinkEmail(row, today);
    if (count === null) return json({ error: "We've already sent this 3 times today. Check your spam folder." }, 429);
    // Counted before sending, and only if nobody else counted meanwhile, so quick clicks can't pass the limit.
    const { data: counted } = await admin.from("guest_analyses").update({ link_email_day: today, link_email_count: count })
      .eq("id", row.id).eq("link_email_count", row.link_email_count).select("id");
    if (!counted?.length) return json({ error: "An email is already on its way." }, 429);

    const { sent, error } = await sendMail(guestFixMail(row.guest_email, guestToken));
    console.log(`[FIX LINK EMAIL] analysis=${row.id} sent=${sent}${error ? ` error=${error}` : ""}`);
    if (!sent) return json({ error: FAILED }, 502);
    return json({ sentTo: maskEmail(row.guest_email) });
  } catch (e) {
    console.error("fix-link-email error:", e);
    return json({ error: FAILED }, 500);
  }
});
