-- Referral programme v2 (owner, 2026-11-30): a referrer earns 25% of every purchase their referred
-- user makes in the first 12 months after being referred (10% on done-for-you services). Each
-- commission is held 30 days (refunds), then can be paid out on request once the balance reaches
-- ₹500 / $10: UPI in India, PayPal abroad, paid by hand by the owner.

-- 1. Close the old holes. award_referral_credit was SECURITY DEFINER and executable by anyone, so any
--    caller could hand out credits; the credits themselves never unlocked anything.
REVOKE EXECUTE ON FUNCTION public.award_referral_credit(uuid) FROM PUBLIC, anon, authenticated;

-- 2. Commissions: one row per paid purchase by a referred user.
CREATE TABLE IF NOT EXISTS public.referral_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE CASCADE,
  payment_type text NOT NULL,
  currency text NOT NULL CHECK (currency IN ('INR', 'USD')),
  purchase_amount integer NOT NULL CHECK (purchase_amount > 0),
  rate_percent integer NOT NULL CHECK (rate_percent IN (10, 25)),
  amount integer NOT NULL CHECK (amount >= 0),          -- paise / cents
  status text NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'requested', 'paid', 'reversed')),
  available_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  payout_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ref_comm_referrer ON public.referral_commissions (referrer_user_id, status);

-- 3. Payout requests.
CREATE TABLE IF NOT EXISTS public.referral_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  currency text NOT NULL CHECK (currency IN ('INR', 'USD')),
  amount integer NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('upi', 'paypal')),
  destination text NOT NULL CHECK (length(destination) BETWEEN 3 AND 254),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'paid', 'rejected')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_ref_payouts_status ON public.referral_payouts (status, created_at);
ALTER TABLE public.referral_commissions
  DROP CONSTRAINT IF EXISTS referral_commissions_payout_fk,
  ADD CONSTRAINT referral_commissions_payout_fk FOREIGN KEY (payout_id) REFERENCES public.referral_payouts(id) ON DELETE SET NULL;

ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_payouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.referral_commissions, public.referral_payouts FROM anon, authenticated;
GRANT SELECT ON public.referral_commissions, public.referral_payouts TO authenticated;

DROP POLICY IF EXISTS "Referrer reads own commissions" ON public.referral_commissions;
CREATE POLICY "Referrer reads own commissions" ON public.referral_commissions
  FOR SELECT USING (referrer_user_id = auth.uid() OR public.is_super_admin());
DROP POLICY IF EXISTS "Referrer reads own payouts" ON public.referral_payouts;
CREATE POLICY "Referrer reads own payouts" ON public.referral_payouts
  FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());

-- 4. Record a commission for a paid purchase (service role only: verify-payment, webhook, Studio).
--    Returns the commission id, or NULL when the buyer wasn't referred, the 12 months are over, or
--    it's already recorded.
CREATE OR REPLACE FUNCTION public.record_referral_commission(p_payment_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_pay record;
  v_ref record;
  v_rate integer;
  v_id uuid;
BEGIN
  SELECT id, user_id, payment_type, amount, currency, status INTO v_pay
  FROM public.payments WHERE id = p_payment_id;
  IF NOT FOUND OR v_pay.user_id IS NULL OR v_pay.status <> 'SUCCESS' OR v_pay.amount <= 0 THEN RETURN NULL; END IF;

  SELECT r.created_at, referrer.user_id AS referrer_user_id INTO v_ref
  FROM public.profiles buyer
  JOIN public.referrals r ON r.referred_user_id = buyer.id
  JOIN public.profiles referrer ON referrer.id = r.referrer_id
  WHERE buyer.user_id = v_pay.user_id;
  IF NOT FOUND OR v_ref.referrer_user_id = v_pay.user_id THEN RETURN NULL; END IF;
  IF now() > v_ref.created_at + interval '12 months' THEN RETURN NULL; END IF;

  v_rate := CASE WHEN v_pay.payment_type IN ('PROFILE_OPTIMIZATION', 'AUTO_APPLY_STARTER', 'AUTO_APPLY_PRO') THEN 10 ELSE 25 END;

  INSERT INTO public.referral_commissions
    (referrer_user_id, referred_user_id, payment_id, payment_type, currency, purchase_amount, rate_percent, amount)
  VALUES
    (v_ref.referrer_user_id, v_pay.user_id, v_pay.id, v_pay.payment_type, v_pay.currency, v_pay.amount, v_rate,
     floor(v_pay.amount * v_rate / 100.0)::integer)
  ON CONFLICT (payment_id) DO NOTHING
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.record_referral_commission(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_referral_commission(uuid) TO service_role;

-- 5. Referrer asks to be paid everything available in one currency.
CREATE OR REPLACE FUNCTION public.request_referral_payout(p_currency text, p_method text, p_destination text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_total integer;
  v_min integer := CASE p_currency WHEN 'INR' THEN 50000 WHEN 'USD' THEN 1000 END;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'sign in first' USING ERRCODE = '42501'; END IF;
  IF v_min IS NULL THEN RAISE EXCEPTION 'unknown currency'; END IF;
  IF p_method NOT IN ('upi', 'paypal') THEN RAISE EXCEPTION 'choose UPI or PayPal'; END IF;
  IF p_destination IS NULL OR length(trim(p_destination)) < 3 THEN RAISE EXCEPTION 'enter your UPI ID or PayPal email'; END IF;
  IF EXISTS (SELECT 1 FROM public.referral_payouts WHERE user_id = v_uid AND currency = p_currency AND status = 'requested') THEN
    RAISE EXCEPTION 'you already have a payout request waiting';
  END IF;

  SELECT coalesce(sum(amount), 0) INTO v_total FROM public.referral_commissions
  WHERE referrer_user_id = v_uid AND currency = p_currency AND status = 'held' AND available_at <= now();
  IF v_total < v_min THEN RAISE EXCEPTION 'minimum payout not reached'; END IF;

  INSERT INTO public.referral_payouts (user_id, currency, amount, method, destination)
  VALUES (v_uid, p_currency, v_total, p_method, trim(p_destination))
  RETURNING id INTO v_id;

  UPDATE public.referral_commissions SET status = 'requested', payout_id = v_id
  WHERE referrer_user_id = v_uid AND currency = p_currency AND status = 'held' AND available_at <= now();
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.request_referral_payout(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_referral_payout(text, text, text) TO authenticated;

-- 6. Owner marks a payout paid, or rejects it (its commissions go back to the balance).
CREATE OR REPLACE FUNCTION public.decide_referral_payout(p_id uuid, p_paid boolean, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  UPDATE public.referral_payouts
  SET status = CASE WHEN p_paid THEN 'paid' ELSE 'rejected' END, admin_note = p_note, decided_at = now()
  WHERE id = p_id AND status = 'requested';
  IF NOT FOUND THEN RAISE EXCEPTION 'payout not found or already decided'; END IF;
  UPDATE public.referral_commissions
  SET status = CASE WHEN p_paid THEN 'paid' ELSE 'held' END,
      payout_id = CASE WHEN p_paid THEN payout_id ELSE NULL END
  WHERE payout_id = p_id;
END $$;
REVOKE ALL ON FUNCTION public.decide_referral_payout(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.decide_referral_payout(uuid, boolean, text) TO authenticated;
