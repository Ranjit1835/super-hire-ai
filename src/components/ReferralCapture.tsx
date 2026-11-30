// Remembers ?ref=CODE from any page and applies it once the visitor is signed in.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { captureReferralCode, clearReferralCode, pendingReferralCode } from "@/lib/referral";

export function ReferralCapture() {
  const { search } = useLocation();
  const { user } = useAuth();

  useEffect(() => { captureReferralCode(search); }, [search]);

  useEffect(() => {
    const code = user ? pendingReferralCode() : null;
    if (!code) return;
    supabase.functions.invoke("referral", { body: { action: "apply", code } }).then(({ error }) => {
      // Applied or refused for good (own code, old account…): either way it's done. A network error
      // keeps the code for the next visit.
      if (!error) clearReferralCode();
    });
  }, [user]);

  return null;
}
