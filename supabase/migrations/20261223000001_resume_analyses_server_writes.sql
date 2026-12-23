-- resume_analyses rows are written only by edge functions (service role). The browser reads and deletes
-- its own rows and never writes them, so it keeps SELECT and DELETE and loses INSERT and UPDATE.
DROP POLICY IF EXISTS "Users can insert own analyses" ON public.resume_analyses;
REVOKE INSERT, UPDATE ON public.resume_analyses FROM anon, authenticated;
