-- Fix AI Analysis Location Bypass Security Issue
-- Drop the overly permissive policy that allows all authenticated users to view all analysis results
DROP POLICY IF EXISTS "Authenticated users can view analysis" ON public.ai_analysis;

-- Create new location-aware policy that respects the same access control as security_logs
-- Admins can see all analysis, analysts can only see analysis for logs from their location
CREATE POLICY "Users view analysis based on log access"
  ON public.ai_analysis 
  FOR SELECT 
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR
    EXISTS (
      SELECT 1 FROM public.security_logs 
      WHERE id = ANY(ai_analysis.log_ids)
      AND location = (
        SELECT location FROM public.profiles 
        WHERE user_id = auth.uid()
      )
      LIMIT 1
    )
  );