// The free report shows the visitor the start of their own fixed resume. The whole fix is written once and
// kept on the server; only the summary and the first job leave it before payment.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { makeFix, previewOf } from "../_shared/make-fix.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TRIES = 2;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { guestToken, priceClicked } = await req.json();
    if (typeof guestToken !== "string" || !UUID.test(guestToken)) return json({ error: "Report not found" }, 404);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: row } = await admin.from("guest_analyses")
      .select("id, resume_text, analysis_result, expires_at, fix_paid_at, fix_preview, fix_preview_tries, fix_clicked_at")
      .eq("session_token", guestToken).is("claimed_by", null).maybeSingle();
    if (!row || new Date(row.expires_at) < new Date()) return json({ error: "Report not found" }, 404);
    const count = async (step: string) => {
      const { error } = await admin.rpc("count_funnel_step", { _step: step });
      if (error) console.error("count_funnel_step failed:", error.message);
    };

    // Counted once per report, as a daily total only.
    if (priceClicked === true) {
      if (!row.fix_clicked_at && !row.fix_paid_at) {
        const { data: first } = await admin.from("guest_analyses").update({ fix_clicked_at: new Date().toISOString() })
          .eq("id", row.id).is("fix_clicked_at", null).select("id");
        if (first?.length) await count("price_clicked");
      }
      return json({ ok: true });
    }

    if (row.fix_preview) return json({ preview: previewOf(row.fix_preview) });
    const text = row.resume_text ?? "";
    if (row.fix_paid_at || text.length < 50 || text.length > 50000 || row.fix_preview_tries >= TRIES) return json({ preview: null });
    const firstTry = row.fix_preview_tries === 0;
    // Taken before the AI is called, so reloading the page can't start more than TRIES of them.
    const { data: taken } = await admin.from("guest_analyses").update({ fix_preview_tries: row.fix_preview_tries + 1 })
      .eq("id", row.id).eq("fix_preview_tries", row.fix_preview_tries).select("id");
    if (!taken?.length) return json({ preview: null });
    if (firstTry) await count("report_opened");

    const fixed = await makeFix(text, row.analysis_result, null);
    await admin.from("guest_analyses").update({ fix_preview: fixed }).eq("id", row.id);
    await count("preview_shown");
    return json({ preview: previewOf(fixed) });
  } catch (e) {
    // The report is complete without it.
    console.error("fix-preview error:", e);
    return json({ preview: null });
  }
});
