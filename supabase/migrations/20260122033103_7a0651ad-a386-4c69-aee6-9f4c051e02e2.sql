-- Create device_sessions table to track logged-in devices
CREATE TABLE public.device_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    device_name text NOT NULL,
    device_type text,
    browser text,
    os text,
    ip_address text,
    location text,
    is_active boolean DEFAULT true,
    last_seen_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.device_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for device_sessions
CREATE POLICY "Users can view their own sessions"
ON public.device_sessions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all sessions"
ON public.device_sessions FOR SELECT
USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can insert their own sessions"
ON public.device_sessions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sessions"
ON public.device_sessions FOR UPDATE
USING (auth.uid() = user_id);

-- Add device_id column to security_logs to track which device generated the log
ALTER TABLE public.security_logs 
ADD COLUMN device_id uuid REFERENCES public.device_sessions(id),
ADD COLUMN device_name text;

-- Enable realtime for device_sessions
ALTER PUBLICATION supabase_realtime ADD TABLE public.device_sessions;