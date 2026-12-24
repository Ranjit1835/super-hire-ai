-- Cover letters written with a paid Resume Fix. Written and read only by edge functions; rows go when the
-- analysis goes. The pasted job text isn't kept, only a hash of the request.
CREATE TABLE IF NOT EXISTS public.cover_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_analysis_id uuid REFERENCES public.guest_analyses(id) ON DELETE CASCADE,
  resume_analysis_id uuid REFERENCES public.resume_analyses(id) ON DELETE CASCADE,
  request_hash text NOT NULL,
  letter jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cover_letters_one_owner CHECK (num_nonnulls(guest_analysis_id, resume_analysis_id) = 1)
);
CREATE UNIQUE INDEX IF NOT EXISTS cover_letters_guest_request ON public.cover_letters (guest_analysis_id, request_hash);
CREATE UNIQUE INDEX IF NOT EXISTS cover_letters_resume_request ON public.cover_letters (resume_analysis_id, request_hash);
ALTER TABLE public.cover_letters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cover_letters FROM anon, authenticated;
