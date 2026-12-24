-- How many times a buyer had their fix link emailed again, and on which day: at most 3 a day.
ALTER TABLE public.guest_analyses
  ADD COLUMN IF NOT EXISTS link_email_day date,
  ADD COLUMN IF NOT EXISTS link_email_count integer NOT NULL DEFAULT 0;
