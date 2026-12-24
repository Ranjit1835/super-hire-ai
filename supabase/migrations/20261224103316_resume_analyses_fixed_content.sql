-- The paid fix of a signed-in buyer, kept like a guest's: opening it again shows the same resume, with the
-- answers they added. Written by edge functions only (no INSERT or UPDATE grant for the browser).
ALTER TABLE public.resume_analyses ADD COLUMN IF NOT EXISTS fixed_content jsonb;
