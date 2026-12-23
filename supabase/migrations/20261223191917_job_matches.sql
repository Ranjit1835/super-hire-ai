-- A job post compared with a checked resume. Written and read only by edge functions; rows go when the
-- analysis goes (7-day guest cleanup, account deletion). The job text itself isn't kept, only its hash.
CREATE TABLE IF NOT EXISTS public.job_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_analysis_id uuid REFERENCES public.guest_analyses(id) ON DELETE CASCADE,
  resume_analysis_id uuid REFERENCES public.resume_analyses(id) ON DELETE CASCADE,
  job_hash text NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT job_matches_one_owner CHECK (num_nonnulls(guest_analysis_id, resume_analysis_id) = 1)
);
CREATE UNIQUE INDEX IF NOT EXISTS job_matches_guest_job ON public.job_matches (guest_analysis_id, job_hash);
CREATE UNIQUE INDEX IF NOT EXISTS job_matches_resume_job ON public.job_matches (resume_analysis_id, job_hash);
ALTER TABLE public.job_matches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.job_matches FROM anon, authenticated;
