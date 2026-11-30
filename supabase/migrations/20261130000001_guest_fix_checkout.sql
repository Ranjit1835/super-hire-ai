-- Resume Fix without an account (owner, 2026-11-30): a visitor can pay for the fix straight from the
-- guest report. The guest token in the link is their access; the email they give at checkout is for
-- the receipt and for support to find the purchase. Signing in later moves the purchase onto the account.

-- A payment belongs to a user, or (guest checkout) to a guest analysis.
ALTER TABLE public.payments
  ALTER COLUMN user_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS guest_analysis_id uuid REFERENCES public.guest_analyses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS guest_email text;

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_owner_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_owner_check
  CHECK (user_id IS NOT NULL OR guest_analysis_id IS NOT NULL OR guest_email IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_payments_guest_analysis ON public.payments (guest_analysis_id)
  WHERE guest_analysis_id IS NOT NULL;

-- What the guest bought, and the generated fix (stored so reopening the link doesn't pay for the AI again).
ALTER TABLE public.guest_analyses
  ADD COLUMN IF NOT EXISTS fix_paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS fix_payment_id uuid,
  ADD COLUMN IF NOT EXISTS guest_email text,
  ADD COLUMN IF NOT EXISTS fixed_content jsonb;

-- Unpaid guest checks are still deleted after 7 days. A paid one is kept for 90 days so the buyer can
-- come back to the fix (the privacy policy needs the same wording; see docs/legal/privacy-policy.md).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    PERFORM cron.schedule(
      'delete-old-guest-analyses',
      '17 3 * * *',
      $job$DELETE FROM public.guest_analyses
           WHERE (fix_paid_at IS NULL AND created_at < now() - interval '7 days')
              OR (fix_paid_at IS NOT NULL AND fix_paid_at < now() - interval '90 days')$job$
    );
  END IF;
END $$;
