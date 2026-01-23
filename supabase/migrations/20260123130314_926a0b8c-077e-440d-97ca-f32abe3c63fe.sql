-- Tighten overly-permissive INSERT policies flagged by linter.
-- These tables should only be insertable by backend using a service-role context.

-- security_logs
DROP POLICY IF EXISTS "Service role can insert logs" ON public.security_logs;
CREATE POLICY "Service role can insert logs"
ON public.security_logs
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- alerts
DROP POLICY IF EXISTS "Service role can insert alerts" ON public.alerts;
CREATE POLICY "Service role can insert alerts"
ON public.alerts
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- ai_analysis
DROP POLICY IF EXISTS "Service role can insert analysis" ON public.ai_analysis;
CREATE POLICY "Service role can insert analysis"
ON public.ai_analysis
FOR INSERT
WITH CHECK (auth.role() = 'service_role');
