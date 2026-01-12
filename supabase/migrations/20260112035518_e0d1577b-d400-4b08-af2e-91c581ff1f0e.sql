-- Fix #1: Security Logs Exposed to All Users
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view logs" ON public.security_logs;

-- Create location-restricted policy for analysts, full access for admins
CREATE POLICY "Users view logs based on role and location"
  ON public.security_logs 
  FOR SELECT 
  TO authenticated
  USING (
    CASE 
      WHEN public.has_role(auth.uid(), 'admin') THEN true
      ELSE location = (
        SELECT location FROM public.profiles 
        WHERE user_id = auth.uid()
      )
    END
  );