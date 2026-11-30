import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { INR_AMOUNTS, PAYMENT_TYPES, USD_AMOUNTS, fixAmount } from "../_shared/prices.ts";
import { chargeCurrency } from "../_shared/geo.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

async function createRazorpayOrder(amount: number, currency: "INR" | "USD", notes: Record<string, string>) {
  const keyId = Deno.env.get("RAZORPAY_KEY_ID")!;
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
  const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + btoa(`${keyId}:${keySecret}`) },
    body: JSON.stringify({ amount, currency, receipt: crypto.randomUUID(), payment_capture: 1, notes }),
  });
  if (!rpRes.ok) throw new Error(`Razorpay order failed: ${await rpRes.text()}`);
  return { order: await rpRes.json(), keyId };
}

// Guest checkout (no account): only a Resume Fix, for an unclaimed, unexpired guest analysis. The
// guest token from the results link is the credential; the email is for the receipt and for support.
// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function guestFixOrder(admin: any, body: Record<string, unknown>, currency: "INR" | "USD") {
  const guestToken = body.guestToken;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (body.paymentType !== "RESUME_FIX") throw new Error("Sign in to buy this plan");
  if (typeof guestToken !== "string" || !UUID.test(guestToken)) throw new Error("Invalid guest token");
  if (!EMAIL.test(email) || email.length > 254) throw new Error("Enter a valid email for your receipt");

  const { data: guest } = await admin
    .from("guest_analyses")
    .select("id, expires_at, fix_paid_at, claimed_by, resume_type")
    .eq("session_token", guestToken)
    .maybeSingle();
  if (!guest || guest.claimed_by) throw new Error("Analysis not found. Check your resume again.");
  if (guest.fix_paid_at) return { alreadyUnlocked: true };
  if (new Date(guest.expires_at) < new Date()) throw new Error("Analysis expired. Please upload again.");

  // Anyone with the link can start a checkout, so cap open orders per analysis.
  const { count } = await admin
    .from("payments")
    .select("id", { count: "exact", head: true })
    .eq("guest_analysis_id", guest.id)
    .gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 5) throw new Error("Too many payment attempts. Please try again in an hour.");

  // Student / fresher resumes pay the student price (detected by analyze-resume, stored on the row).
  const amount = fixAmount(currency, guest.resume_type);
  const { order, keyId } = await createRazorpayOrder(amount, currency, { guest_analysis_id: guest.id, email });

  const { data: payment, error } = await admin.from("payments").insert({
    user_id: null,
    guest_analysis_id: guest.id,
    guest_email: email,
    payment_type: "RESUME_FIX",
    amount,
    currency,
    razorpay_order_id: order.id,
    status: "INITIATED",
  }).select("id").single();
  if (error) throw error;
  await admin.from("guest_analyses").update({ guest_email: email }).eq("id", guest.id);

  console.log(`[PAYMENT AUDIT] guest=${guest.id} type=RESUME_FIX currency=${currency} amount=${amount}`);
  return { orderId: order.id, keyId, amount, currency, paymentId: payment.id, email };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      const body = await req.json();
      if (!body?.guestToken) throw new Error("Missing authorization");
      const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      return new Response(JSON.stringify(await guestFixOrder(admin, body, await chargeCurrency(req, body.currency))), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) throw new Error("Unauthorized");

    const body = await req.json();
    const { paymentType, resumeBuilderId } = body;
    let resumeAnalysisId: string | undefined = body.resumeAnalysisId;
    // The visitor's country (from the edge) sets the currency, so the India price can't be chosen
    // from abroad by editing the request.
    const currency = await chargeCurrency(req, body.currency);

    if (!PAYMENT_TYPES.includes(paymentType)) {
      throw new Error("Invalid paymentType");
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Idempotency checks
    // Check UNLIMITED plan upfront — auto-unlock for all paid features
    const { data: unlimitedCheck } = await admin
      .from("profiles")
      .select("plan_type, plan_expiry_date")
      .eq("user_id", user.id)
      .single();
    const isUnlimitedPlan = unlimitedCheck?.plan_type === "UNLIMITED" && unlimitedCheck?.plan_expiry_date && new Date(unlimitedCheck.plan_expiry_date) > new Date();

    if (paymentType === "ONE_TIME_FIX") {
      if (!resumeAnalysisId) throw new Error("resumeAnalysisId required for ONE_TIME_FIX");
      const { data: resume } = await admin
        .from("resume_analyses")
        .select("id, user_id, is_paid_fix_unlocked")
        .eq("id", resumeAnalysisId)
        .single();
      if (!resume || resume.user_id !== user.id) throw new Error("Resume not found");
      if (resume.is_paid_fix_unlocked || isUnlimitedPlan) {
        if (isUnlimitedPlan && !resume.is_paid_fix_unlocked) {
          await admin.from("resume_analyses").update({ is_paid_fix_unlocked: true }).eq("id", resumeAnalysisId);
        }
        return new Response(JSON.stringify({ alreadyUnlocked: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (paymentType === "EARLY_BIRD_ACCESS") {
      const { data: profile } = await admin
        .from("profiles")
        .select("early_bird_active, early_bird_expiry_date")
        .eq("user_id", user.id)
        .single();
      if (profile?.early_bird_active && profile.early_bird_expiry_date && new Date(profile.early_bird_expiry_date) > new Date()) {
        return new Response(JSON.stringify({ alreadyUnlocked: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (paymentType === "RESUME_BUILDER") {
      if (!resumeBuilderId) throw new Error("resumeBuilderId required for RESUME_BUILDER");
      // Check UNLIMITED plan or early bird access — resume builder is free for these users
      if (isUnlimitedPlan) {
        await admin.from("resume_builders").update({ is_paid: true, paid_at: new Date().toISOString() }).eq("id", resumeBuilderId);
        return new Response(JSON.stringify({ alreadyUnlocked: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: ebProfile } = await admin
        .from("profiles")
        .select("early_bird_active, early_bird_expiry_date")
        .eq("user_id", user.id)
        .single();
      if (ebProfile?.early_bird_active && ebProfile.early_bird_expiry_date && new Date(ebProfile.early_bird_expiry_date) > new Date()) {
        // Auto-unlock for early bird
        await admin.from("resume_builders").update({ is_paid: true, paid_at: new Date().toISOString() }).eq("id", resumeBuilderId);
        return new Response(JSON.stringify({ alreadyUnlocked: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: rb } = await admin
        .from("resume_builders")
        .select("id, user_id, is_paid")
        .eq("id", resumeBuilderId)
        .single();
      if (!rb || rb.user_id !== user.id) throw new Error("Resume build not found");
      if (rb.is_paid) {
        return new Response(JSON.stringify({ alreadyUnlocked: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Idempotency checks for new plan types
    if (paymentType === "RESUME_FIX") {
      if (!resumeAnalysisId) throw new Error("resumeAnalysisId required for RESUME_FIX");
      const { data: resume } = await admin.from("resume_analyses").select("id, user_id, is_paid_fix_unlocked").eq("id", resumeAnalysisId).single();
      if (!resume || resume.user_id !== user.id) throw new Error("Resume not found");
      if (resume.is_paid_fix_unlocked || isUnlimitedPlan) {
        if (isUnlimitedPlan && !resume.is_paid_fix_unlocked) {
          await admin.from("resume_analyses").update({ is_paid_fix_unlocked: true }).eq("id", resumeAnalysisId);
        }
        return new Response(JSON.stringify({ alreadyUnlocked: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    if (paymentType === "RESUME_BUILD") {
      if (!resumeBuilderId) throw new Error("resumeBuilderId required for RESUME_BUILD");
      const { data: planProfile } = await admin.from("profiles").select("plan_type, plan_expiry_date, early_bird_active, early_bird_expiry_date").eq("user_id", user.id).single();
      const hasActivePlan = (planProfile?.plan_type === "UNLIMITED" || planProfile?.early_bird_active) && planProfile?.plan_expiry_date && new Date(planProfile.plan_expiry_date) > new Date();
      if (hasActivePlan) {
        await admin.from("resume_builders").update({ is_paid: true, paid_at: new Date().toISOString() }).eq("id", resumeBuilderId);
        return new Response(JSON.stringify({ alreadyUnlocked: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const { data: rb } = await admin.from("resume_builders").select("id, user_id, is_paid").eq("id", resumeBuilderId).single();
      if (!rb || rb.user_id !== user.id) throw new Error("Resume build not found");
      if (rb.is_paid) return new Response(JSON.stringify({ alreadyUnlocked: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (paymentType === "UNLIMITED_PLAN") {
      const { data: planProfile } = await admin.from("profiles").select("plan_type, plan_expiry_date, early_bird_active, early_bird_expiry_date").eq("user_id", user.id).single();
      const isActive = (planProfile?.plan_type === "UNLIMITED" || planProfile?.early_bird_active) && planProfile?.plan_expiry_date && new Date(planProfile.plan_expiry_date) > new Date();
      if (isActive) return new Response(JSON.stringify({ alreadyUnlocked: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (paymentType === "COMBO_PLAN") {
      // A combo unlocks one resume and adds one interview, so it can be bought again for another resume.
      if (!resumeAnalysisId) {
        const { data: latest } = await admin
          .from("resume_analyses")
          .select("id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        resumeAnalysisId = latest?.id;
      }
      if (!resumeAnalysisId) throw new Error("Scan a resume before buying the Combo");
      const { data: resume } = await admin.from("resume_analyses").select("id, user_id").eq("id", resumeAnalysisId).single();
      if (!resume || resume.user_id !== user.id) throw new Error("Resume not found");
      if (isUnlimitedPlan) return new Response(JSON.stringify({ alreadyUnlocked: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Student Pro: only for someone whose latest resume check reads as a student / fresher resume.
    if (paymentType === "PRO_STUDENT_MONTH") {
      const { data: latest } = await admin
        .from("resume_analyses")
        .select("resume_type")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latest?.resume_type !== "STUDENT") throw new Error("Student Pro is for student and fresher resumes. Check your resume first.");
    }

    const amountMap = currency === "USD" ? USD_AMOUNTS : INR_AMOUNTS;
    let baseAmount = amountMap[paymentType] ?? (currency === "USD" ? 900 : 29900);
    let amount = baseAmount;
    let discountApplied = false;
    let isStudent = false;

    // Check resume type for student detection
    if (resumeAnalysisId) {
      const { data: resumeData } = await admin
        .from("resume_analyses")
        .select("resume_type")
        .eq("id", resumeAnalysisId)
        .eq("user_id", user.id) // only the buyer's own resume can make them a student
        .maybeSingle();
      if (resumeData?.resume_type === "STUDENT") {
        isStudent = true;
      }
    }

    // If no resumeAnalysisId (EARLY_BIRD), check user's latest analysis
    if (!resumeAnalysisId && paymentType === "EARLY_BIRD_ACCESS") {
      const { data: latestResume } = await admin
        .from("resume_analyses")
        .select("resume_type")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latestResume?.resume_type === "STUDENT") {
        isStudent = true;
      }
    }

    // Resume Fix of a student / fresher resume: student price.
    if (isStudent && (paymentType === "RESUME_FIX" || paymentType === "ONE_TIME_FIX")) {
      amount = fixAmount(currency, "STUDENT");
      discountApplied = amount !== baseAmount;
    }

    if (isStudent) {
      const { data: profile } = await admin
        .from("profiles")
        .select("first_time_fix_used, first_time_early_bird_used")
        .eq("user_id", user.id)
        .single();

      // Student discount for unlimited plan
      if ((paymentType === "EARLY_BIRD_ACCESS" || paymentType === "UNLIMITED_PLAN") && profile && !profile.first_time_early_bird_used) {
        amount = currency === "USD" ? 2900 : 149900; // $29 or ₹1,499 (student pricing)
        discountApplied = true;
      }
    }

    console.log(`[PAYMENT AUDIT] user=${user.id} type=${paymentType} currency=${currency} baseAmount=${baseAmount} finalAmount=${amount} isStudent=${isStudent} discountApplied=${discountApplied}`);

    const { order: rpOrder, keyId: RAZORPAY_KEY_ID } = await createRazorpayOrder(amount, currency, { user_id: user.id });

    // Save payment record
    const { data: payment, error: insertErr } = await admin.from("payments").insert({
      user_id: user.id,
      resume_analysis_id: resumeAnalysisId || null,
      resume_builder_id: resumeBuilderId || null,
      payment_type: paymentType,
      amount,
      currency,
      razorpay_order_id: rpOrder.id,
      status: "INITIATED",
    }).select("id").single();

    if (insertErr) throw insertErr;

    return new Response(JSON.stringify({
      orderId: rpOrder.id,
      keyId: RAZORPAY_KEY_ID,
      amount,
      currency,
      paymentId: payment.id,
      discountApplied,
      isStudent,
      originalAmount: baseAmount,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
