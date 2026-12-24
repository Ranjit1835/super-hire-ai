-- The fix written for the preview on the free report, reused when the visitor pays, and daily totals of the
-- steps towards buying. The totals hold a date, a step and a number, nothing about the visitor.
ALTER TABLE public.guest_analyses
  ADD COLUMN IF NOT EXISTS fix_preview jsonb,
  ADD COLUMN IF NOT EXISTS fix_preview_tries integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fix_clicked_at timestamptz;

CREATE TABLE IF NOT EXISTS public.funnel_daily (
  day date NOT NULL,
  step text NOT NULL CHECK (step IN ('report_opened', 'preview_shown', 'price_clicked')),
  n integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, step)
);
ALTER TABLE public.funnel_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.funnel_daily FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.count_funnel_step(_step text) RETURNS void
LANGUAGE sql SET search_path = '' AS $$
  INSERT INTO public.funnel_daily (day, step, n) VALUES ((now() AT TIME ZONE 'Asia/Kolkata')::date, _step, 1)
  ON CONFLICT (day, step) DO UPDATE SET n = public.funnel_daily.n + 1;
$$;
REVOKE ALL ON FUNCTION public.count_funnel_step(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_funnel_step(text) TO service_role;
GRANT ALL ON public.funnel_daily TO service_role;
