// deno-lint-ignore-file no-explicit-any
// What a successful payment grants. Both verify-payment (the browser came back) and razorpay-webhook
// (the browser closed, or the webhook won the race) run this, so the two can't drift apart. They can
// also run at the same moment: the fulfilled_at claim means only the first caller grants anything.
// Studio passes aren't here: studio-create-session creates the session because it needs the resume id.

import { mailGuestFix } from "./fix-mail.ts";

export interface FulfilablePayment {
  id: string;
  /** Null for a guest checkout (Resume Fix bought without an account). */
  user_id: string | null;
  guest_analysis_id?: string | null;
  guest_email?: string | null;
  payment_type: string;
  resume_analysis_id?: string | null;
  resume_builder_id?: string | null;
}

const FIX_TYPES = new Set(["ONE_TIME_FIX", "RESUME_FIX", "COMBO_PLAN"]);
const BUILD_TYPES = new Set(["RESUME_BUILDER", "RESUME_BUILD"]);
const YEAR_PLAN_TYPES = new Set(["EARLY_BIRD_ACCESS", "UNLIMITED_PLAN"]);
const INTERVIEW_TYPES = new Set(["AI_INTERVIEW", "MOCK_INTERVIEW", "COMBO_PLAN"]);
const PRO_TYPES = new Set(["PRO_MONTH", "PRO_STUDENT_MONTH"]);
const SERVICE_TYPES = new Set(["PROFILE_OPTIMIZATION", "AUTO_APPLY_STARTER", "AUTO_APPLY_PRO"]);
const PRO_DAYS = 30;
const PACK_INTERVIEWS = 5;

function check(result: { error?: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function grant(admin: any, payment: FulfilablePayment, now: Date) {
  const type = payment.payment_type;

  // Guest checkout: only a Resume Fix can be bought, and it unlocks the guest analysis. The row is kept
  // for 90 days (not 7) so the buyer can come back through their link.
  if (!payment.user_id) {
    if (!FIX_TYPES.has(type) || !payment.guest_analysis_id) throw new Error("Guest payment has nothing to unlock");
    const keepUntil = new Date(now);
    keepUntil.setDate(keepUntil.getDate() + 90);
    check(await admin.from("guest_analyses").update({
      fix_paid_at: now.toISOString(),
      fix_payment_id: payment.id,
      expires_at: keepUntil.toISOString(),
    }).eq("id", payment.guest_analysis_id));
    return;
  }

  if (FIX_TYPES.has(type) && payment.resume_analysis_id) {
    check(await admin.from("resume_analyses").update({
      is_paid_fix_unlocked: true,
      paid_fix_unlocked_at: now.toISOString(),
    }).eq("id", payment.resume_analysis_id));
  }

  if (BUILD_TYPES.has(type) && payment.resume_builder_id) {
    check(await admin.from("resume_builders").update({
      is_paid: true,
      paid_at: now.toISOString(),
    }).eq("id", payment.resume_builder_id));
  }

  if (YEAR_PLAN_TYPES.has(type)) {
    const expiry = new Date(now);
    expiry.setDate(expiry.getDate() + 365);
    check(await admin.from("profiles").update({
      plan_type: "UNLIMITED",
      plan_expiry_date: expiry.toISOString(),
      early_bird_active: true,
      early_bird_expiry_date: expiry.toISOString(),
    }).eq("user_id", payment.user_id));
  }

  if (type === "COMBO_PLAN") {
    check(await admin.from("profiles").update({ plan_type: "COMBO" }).eq("user_id", payment.user_id));
  }

  if (INTERVIEW_TYPES.has(type)) {
    check(await admin.rpc("add_b2c_interview_credit", { p_user_id: payment.user_id }));
  }

  if (type === "INTERVIEW_PACK_5") {
    for (let i = 0; i < PACK_INTERVIEWS; i++) {
      check(await admin.rpc("add_b2c_interview_credit", { p_user_id: payment.user_id }));
    }
  }

  // Pro is a 30-day pass (no auto-renew). It rides on the early-bird access every paid check already
  // honours (fix unlocked, 10 interviews a month, builder free) plus plan_type PRO for Studio. Buying
  // again while active adds 30 days to the end; an active yearly Unlimited plan is never downgraded.
  if (PRO_TYPES.has(type)) {
    const { data: current } = await admin
      .from("profiles")
      .select("plan_type, plan_expiry_date, early_bird_expiry_date")
      .eq("user_id", payment.user_id)
      .single();
    const activeUntil = [current?.early_bird_expiry_date, current?.plan_type === "PRO" ? current?.plan_expiry_date : null]
      .filter(Boolean).map((d: string) => new Date(d)).filter((d: Date) => d > now)
      .sort((a: Date, b: Date) => b.getTime() - a.getTime())[0];
    const expiry = new Date(activeUntil ?? now);
    expiry.setDate(expiry.getDate() + PRO_DAYS);
    const unlimitedActive = current?.plan_type === "UNLIMITED" && current?.plan_expiry_date && new Date(current.plan_expiry_date) > now;
    check(await admin.from("profiles").update({
      ...(unlimitedActive ? {} : { plan_type: "PRO", plan_expiry_date: expiry.toISOString() }),
      early_bird_active: true,
      early_bird_expiry_date: expiry.toISOString(),
    }).eq("user_id", payment.user_id));
  }

  if (SERVICE_TYPES.has(type)) {
    const periodEnd = new Date(now);
    periodEnd.setDate(periodEnd.getDate() + 30);
    check(await admin.from("service_orders").insert({
      user_id: payment.user_id,
      payment_id: payment.id,
      service_type: type,
      status: "awaiting_intake",
      period_end: type === "PROFILE_OPTIMIZATION" ? null : periodEnd.toISOString(),
    }));
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("total_payments, first_time_fix_used, first_time_early_bird_used")
    .eq("user_id", payment.user_id)
    .single();

  const profileUpdate: Record<string, unknown> = { total_payments: (profile?.total_payments || 0) + 1 };
  if ((type === "ONE_TIME_FIX" || type === "RESUME_FIX") && !profile?.first_time_fix_used) {
    profileUpdate.first_time_fix_used = true;
  }
  if (YEAR_PLAN_TYPES.has(type) && !profile?.first_time_early_bird_used) {
    profileUpdate.first_time_early_bird_used = true;
  }
  check(await admin.from("profiles").update(profileUpdate).eq("user_id", payment.user_id));
}

/** Grant what this payment bought. Returns false when another caller already did. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fulfilPayment(admin: any, payment: FulfilablePayment, now = new Date()): Promise<boolean> {
  const { data: claimed, error } = await admin
    .from("payments")
    .update({ fulfilled_at: now.toISOString() })
    .eq("id", payment.id)
    .is("fulfilled_at", null)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!claimed) return false;

  try {
    await grant(admin, payment, now);
  } catch (e) {
    // Release the claim so a retry (Razorpay redelivers webhooks) can still deliver what was paid for.
    await admin.from("payments").update({ fulfilled_at: null }).eq("id", payment.id);
    throw e;
  }
  await recordReferralCommission(admin, payment.id);
  if (!payment.user_id) await mailGuestFix(admin, payment);
  return true;
}

/** 25% (10% on services) to whoever referred the buyer, if within 12 months. Never blocks delivery:
 *  a failure is logged, and the payment id is unique in referral_commissions so a rerun can't double it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function recordReferralCommission(admin: any, paymentId: string): Promise<void> {
  try {
    const { error } = await admin.rpc("record_referral_commission", { p_payment_id: paymentId });
    if (error) console.error(`[REFERRAL] commission for payment ${paymentId} failed: ${error.message}`);
  } catch (e) {
    console.error(`[REFERRAL] commission for payment ${paymentId} failed:`, e);
  }
}
