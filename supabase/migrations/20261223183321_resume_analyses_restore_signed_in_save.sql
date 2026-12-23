-- analyze-resume and claim-guest-analysis save a signed-in user's result with that user's own
-- permissions, so 20261223132047 stopped those saves. Allow the insert again, but only for the columns
-- they write: is_paid_fix_unlocked and paid_fix_unlocked_at stay server-only.
DROP POLICY IF EXISTS "Users can insert own analyses" ON public.resume_analyses;
CREATE POLICY "Users can insert own analyses" ON public.resume_analyses
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
GRANT INSERT (
  user_id, file_name, content_hash, resume_text, ats_score, recruiter_scan_score,
  keyword_strength_score, quantification_score, structure_score, interview_probability,
  market_competitiveness, analysis_result, resume_type
) ON public.resume_analyses TO authenticated;
