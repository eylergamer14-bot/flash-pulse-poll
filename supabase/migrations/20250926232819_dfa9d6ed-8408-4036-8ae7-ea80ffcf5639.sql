-- Create app_settings table for system configuration
CREATE TABLE public.app_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text UNIQUE NOT NULL,
  setting_value jsonb NOT NULL,
  category text NOT NULL DEFAULT 'general',
  description text,
  updated_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on app_settings
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for app_settings
CREATE POLICY "Admins can view all settings" 
ON public.app_settings 
FOR SELECT 
USING (public.is_user_admin(auth.uid()));

CREATE POLICY "Admins can manage all settings" 
ON public.app_settings 
FOR ALL 
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));

-- Insert default system settings
INSERT INTO public.app_settings (setting_key, setting_value, category, description) VALUES
('daily_vote_limit', '10', 'limits', 'Maximum votes per day for guest users'),
('polls_per_user_limit', '5', 'limits', 'Maximum polls per user per day'),
('maintenance_mode', 'false', 'system', 'Enable maintenance mode'),
('registration_enabled', 'true', 'system', 'Allow new user registrations'),
('global_poll_creation', 'true', 'features', 'Allow creation of global polls'),
('auto_moderation', 'true', 'moderation', 'Enable automatic content moderation'),
('suspicious_activity_threshold', '5', 'security', 'Threshold for marking activity as suspicious'),
('session_timeout_hours', '24', 'security', 'Session timeout in hours');

-- Create function to update settings timestamp
CREATE OR REPLACE FUNCTION public.update_setting_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_app_settings_timestamp
    BEFORE UPDATE ON public.app_settings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_setting_timestamp();