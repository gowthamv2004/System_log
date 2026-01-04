-- Add location column to profiles table for center-based access
ALTER TABLE public.profiles 
ADD COLUMN location text;

-- Update the handle_new_user function to include location from signup metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email, location)
  VALUES (
    NEW.id, 
    NEW.raw_user_meta_data ->> 'full_name', 
    NEW.email,
    NEW.raw_user_meta_data ->> 'location'
  );
  
  -- Default role is analyst
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'analyst');
  
  -- Create default alert settings
  INSERT INTO public.alert_settings (user_id, notification_email)
  VALUES (NEW.id, NEW.email);
  
  RETURN NEW;
END;
$$;