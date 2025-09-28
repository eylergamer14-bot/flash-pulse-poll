-- Allow all authenticated users to read ONLY the mapbox_access_token setting
-- This enables normal users to access maps without being able to configure other settings
CREATE POLICY "Users can read mapbox token" ON public.app_settings
FOR SELECT 
TO authenticated
USING (
  auth.uid() IS NOT NULL 
  AND setting_key = 'mapbox_access_token'
);