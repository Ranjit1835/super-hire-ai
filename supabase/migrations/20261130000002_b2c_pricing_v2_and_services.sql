-- B2C pricing v2 (owner, 2026-11-30): .99 USD prices with an India price set, Pro as a 30-day pass
-- (one-time, no auto-renew), a 5-interview pack, and two done-for-you services bought online and
-- followed by an intake form.

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_payment_type_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_payment_type_check
  CHECK (payment_type IN (
    'ONE_TIME_FIX', 'EARLY_BIRD_ACCESS', 'RESUME_BUILDER', 'MOCK_INTERVIEW',
    'RESUME_FIX', 'RESUME_BUILD', 'AI_INTERVIEW', 'COMBO_PLAN', 'UNLIMITED_PLAN',
    'STUDIO_SINGLE', 'STUDIO_WEEKLY', 'STUDIO_YEARLY',
    'PRO_MONTH', 'PRO_STUDENT_MONTH', 'INTERVIEW_PACK_5',
    'PROFILE_OPTIMIZATION', 'AUTO_APPLY_STARTER', 'AUTO_APPLY_PRO'
  ));

-- Done-for-you orders. Created by the payment webhook/verify (service role) once paid; the buyer then
-- fills in the intake; the owner (super admin) works the order and moves its status.
CREATE TABLE IF NOT EXISTS public.service_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_id uuid UNIQUE REFERENCES public.payments(id) ON DELETE SET NULL,
  service_type text NOT NULL CHECK (service_type IN ('PROFILE_OPTIMIZATION', 'AUTO_APPLY_STARTER', 'AUTO_APPLY_PRO')),
  status text NOT NULL DEFAULT 'awaiting_intake'
    CHECK (status IN ('awaiting_intake', 'in_progress', 'delivered', 'cancelled')),
  intake jsonb,
  intake_submitted_at timestamptz,
  -- Auto-apply runs for the 30 days it was paid for.
  period_end timestamptz,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_orders_user ON public.service_orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_orders_status ON public.service_orders (status, created_at DESC);

ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Buyers read own service orders" ON public.service_orders;
CREATE POLICY "Buyers read own service orders" ON public.service_orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_super_admin());

-- The buyer may fill in the intake while the order isn't finished; the owner may update anything.
DROP POLICY IF EXISTS "Buyers fill intake, owner works orders" ON public.service_orders;
CREATE POLICY "Buyers fill intake, owner works orders" ON public.service_orders
  FOR UPDATE
  USING ((user_id = auth.uid() AND status IN ('awaiting_intake', 'in_progress')) OR public.is_super_admin())
  WITH CHECK ((user_id = auth.uid() AND status IN ('awaiting_intake', 'in_progress')) OR public.is_super_admin());

REVOKE ALL ON public.service_orders FROM anon, authenticated;
GRANT SELECT ON public.service_orders TO authenticated;
-- Column grants: a buyer can only ever write the intake; status and notes are for the owner, who goes
-- through b2c_update_service_order (below) so the column grant stays narrow.
GRANT UPDATE (intake, intake_submitted_at) ON public.service_orders TO authenticated;

-- Submitting the intake moves a new order into the owner's queue.
CREATE OR REPLACE FUNCTION public.b2c_service_order_intake_status()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.intake IS DISTINCT FROM OLD.intake AND NEW.intake IS NOT NULL THEN
    NEW.intake_submitted_at := now();
    IF OLD.status = 'awaiting_intake' THEN NEW.status := 'in_progress'; END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_service_order_intake ON public.service_orders;
CREATE TRIGGER trg_service_order_intake BEFORE UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.b2c_service_order_intake_status();

-- Owner: move an order along and leave a note.
CREATE OR REPLACE FUNCTION public.b2c_update_service_order(p_id uuid, p_status text, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501'; END IF;
  UPDATE public.service_orders SET status = p_status, admin_note = p_note WHERE id = p_id;
END $$;
REVOKE ALL ON FUNCTION public.b2c_update_service_order(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.b2c_update_service_order(uuid, text, text) TO authenticated;
