// Referral links. The caller is always the signed-in user from the JWT: never a user_id from the body
// (the old version trusted one, so anyone could read or change anyone's referral data).
//   info  -> my referral code and how many people I've referred
//   apply -> attach me to the referrer whose code I arrived with (new accounts only, once)
// Earnings live in referral_commissions / referral_payouts (read through RLS, paid out by request).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// A referral link only counts for an account made recently, so an existing user can't attach
// themselves to a friend's code later to send them commission.
const NEW_ACCOUNT_DAYS = 14;
const CODE = /^[A-Z0-9]{6,16}$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await asUser.auth.getUser();
    if (authErr || !user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { action, code } = await req.json();

    const { data: me } = await admin.from("profiles").select("id, referral_code, referred_by").eq("user_id", user.id).maybeSingle();
    if (!me) return json({ error: "Profile not found" }, 404);

    if (action === "info") {
      const { count } = await admin.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_id", me.id);
      return json({ referral_code: me.referral_code, referred_count: count ?? 0 });
    }

    if (action === "apply") {
      const c = typeof code === "string" ? code.trim().toUpperCase() : "";
      if (!CODE.test(c)) return json({ applied: false, reason: "invalid_code" });
      if (me.referred_by) return json({ applied: false, reason: "already_referred" });
      const ageDays = (Date.now() - new Date(user.created_at).getTime()) / 86_400_000;
      if (ageDays > NEW_ACCOUNT_DAYS) return json({ applied: false, reason: "account_too_old" });

      const { data: referrer } = await admin.from("profiles").select("id, user_id").eq("referral_code", c).maybeSingle();
      if (!referrer) return json({ applied: false, reason: "invalid_code" });
      if (referrer.user_id === user.id) return json({ applied: false, reason: "own_code" });

      // UNIQUE(referred_user_id): a second apply, even racing this one, can't re-point the referral.
      const { error: insErr } = await admin.from("referrals").insert({ referrer_id: referrer.id, referred_user_id: me.id });
      if (insErr) return json({ applied: false, reason: "already_referred" });
      await admin.from("profiles").update({ referred_by: referrer.id }).eq("id", me.id).is("referred_by", null);
      console.log(`[REFERRAL] ${user.id} referred by profile ${referrer.id}`);
      return json({ applied: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error("referral error:", e);
    return json({ error: "Internal error" }, 500);
  }
});
