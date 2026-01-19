-- =====================================================
-- RBAC AND BRANCH-LEVEL ACCESS CONTROL IMPLEMENTATION
-- =====================================================

-- 1. Create API keys table for agent authentication
CREATE TABLE public.agent_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location TEXT NOT NULL,
  api_key_hash TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  UNIQUE(api_key_hash)
);

-- Enable RLS on agent_api_keys
ALTER TABLE public.agent_api_keys ENABLE ROW LEVEL SECURITY;

-- Only admins can manage API keys
CREATE POLICY "Admins can manage agent API keys"
  ON public.agent_api_keys
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 2. Fix alerts RLS - Replace overly permissive policy with location-based access
DROP POLICY IF EXISTS "Authenticated users can view alerts" ON public.alerts;
DROP POLICY IF EXISTS "Authenticated users can acknowledge alerts" ON public.alerts;

-- Admins see all alerts, analysts see only their location's alerts
CREATE POLICY "Users view alerts based on role and location"
  ON public.alerts
  FOR SELECT
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR
    location = (SELECT location FROM public.profiles WHERE user_id = auth.uid())
  );

-- Users can acknowledge alerts in their location (admins can acknowledge all)
CREATE POLICY "Users acknowledge alerts based on role and location"
  ON public.alerts
  FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin') OR
    location = (SELECT location FROM public.profiles WHERE user_id = auth.uid())
  );

-- 3. Create function to validate agent API key
CREATE OR REPLACE FUNCTION public.validate_agent_api_key(api_key_hash_input TEXT)
RETURNS TABLE(location TEXT, is_valid BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ak.location,
    true as is_valid
  FROM public.agent_api_keys ak
  WHERE ak.api_key_hash = api_key_hash_input
    AND ak.is_active = true;
    
  -- Update last_used_at
  UPDATE public.agent_api_keys
  SET last_used_at = now()
  WHERE api_key_hash = api_key_hash_input AND is_active = true;
END;
$$;