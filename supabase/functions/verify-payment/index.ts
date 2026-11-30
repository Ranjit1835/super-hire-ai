import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { fulfilPayment } from "../_shared/fulfil-payment.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function hmacSHA256(key: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, guestToken } = body;

    // Signed in: the payment must be this user's. Guest checkout: the caller must hold the guest
    // analysis token the payment was made for.
    let user: { id: string } | null = null;
    if (authHeader) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );
      const { data, error: authErr } = await supabase.auth.getUser();
      if (authErr || !data.user) throw new Error("Unauthorized");
      user = data.user;
    } else if (typeof guestToken !== "string") {
      throw new Error("Missing authorization");
    }
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new Error("Missing payment verification fields");
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch payment record
    const { data: payment } = await admin
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", razorpay_order_id)
      .single();

    if (!payment) throw new Error("Payment not found");
    if (user) {
      if (payment.user_id !== user.id) throw new Error("Payment does not belong to user");
    } else {
      if (payment.user_id || !payment.guest_analysis_id) throw new Error("Payment does not belong to this analysis");
      const { data: guest } = await admin
        .from("guest_analyses").select("id").eq("id", payment.guest_analysis_id).eq("session_token", guestToken).maybeSingle();
      if (!guest) throw new Error("Payment does not belong to this analysis");
    }

    // Idempotent: already verified and delivered
    if (payment.status === "SUCCESS" && payment.fulfilled_at) {
      return new Response(JSON.stringify({ success: true, alreadyVerified: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify signature
    const expectedSig = await hmacSHA256(
      Deno.env.get("RAZORPAY_KEY_SECRET")!,
      `${razorpay_order_id}|${razorpay_payment_id}`
    );

    if (expectedSig !== razorpay_signature) {
      await admin.from("payments").update({
        status: "FAILED",
        razorpay_payment_id,
        razorpay_signature,
      }).eq("id", payment.id);
      throw new Error("Signature verification failed");
    }

    // Mark SUCCESS
    await admin.from("payments").update({
      status: "SUCCESS",
      razorpay_payment_id,
      razorpay_signature,
    }).eq("id", payment.id);

    await fulfilPayment(admin, payment);

    console.log(`[PAYMENT VERIFIED] ${user ? `user=${user.id}` : `guest=${payment.guest_analysis_id}`} type=${payment.payment_type} amount=${payment.amount} orderId=${razorpay_order_id}`);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
