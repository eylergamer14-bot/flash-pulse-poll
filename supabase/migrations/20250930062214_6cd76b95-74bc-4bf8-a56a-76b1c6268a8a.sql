-- Drop restrictive policy that only allowed authenticated users
DROP POLICY IF EXISTS "Users can read mapbox token" ON public.app_settings;

-- Create new public policy for Mapbox token access
-- Mapbox public tokens are designed to be exposed on the client side
-- This only allows reading the specific mapbox_access_token setting, not all settings
CREATE POLICY "Anyone can read mapbox token"
ON public.app_settings
FOR SELECT
TO anon, authenticated
USING (setting_key = 'mapbox_access_token');