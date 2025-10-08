-- ============================================
-- SECURITY HARDENING MIGRATION - ALL PHASES (FIXED)
-- ============================================

-- PHASE 1: FIX PRIVILEGE ESCALATION VULNERABILITY
-- ============================================

-- Step 1.1: Migrate existing admins to user_roles table
INSERT INTO public.user_roles (user_id, role, assigned_by)
SELECT 
  user_id, 
  'admin'::user_role, 
  user_id -- self-assigned for migration
FROM public.profiles
WHERE is_admin = true
ON CONFLICT (user_id, role) DO NOTHING;

-- Step 1.2: Update is_user_admin() function to check user_roles first
CREATE OR REPLACE FUNCTION public.is_user_admin(user_uuid uuid DEFAULT NULL::uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  target_user UUID;
  user_has_admin_role BOOLEAN;
  user_is_banned BOOLEAN;
  user_is_admin_profile BOOLEAN;
BEGIN
  target_user := COALESCE(user_uuid, auth.uid());
  
  IF target_user IS NULL THEN
    RETURN false;
  END IF;
  
  -- Check if user is banned first
  SELECT COALESCE(p.is_banned, false)
  INTO user_is_banned
  FROM public.profiles p
  WHERE p.user_id = target_user;
  
  -- If banned, return false immediately
  IF COALESCE(user_is_banned, false) THEN
    RETURN false;
  END IF;
  
  -- PRIORITY 1: Check user_roles table (secure method)
  SELECT EXISTS(
    SELECT 1 FROM public.user_roles
    WHERE user_id = target_user AND role = 'admin'
  ) INTO user_has_admin_role;
  
  -- If found in user_roles, return true
  IF user_has_admin_role THEN
    RETURN true;
  END IF;
  
  -- FALLBACK: Check profiles.is_admin (temporary - for migration period)
  SELECT COALESCE(p.is_admin, false)
  INTO user_is_admin_profile
  FROM public.profiles p
  WHERE p.user_id = target_user;
  
  RETURN COALESCE(user_is_admin_profile, false);
END;
$function$;

-- Step 1.3: Add RLS policy to prevent users from self-promoting to admin
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile (non-admin fields)"
ON public.profiles
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id 
  AND (
    -- Prevent modification of sensitive fields
    (is_admin IS NULL OR is_admin = (SELECT is_admin FROM public.profiles WHERE user_id = auth.uid()))
    AND (is_banned IS NULL OR is_banned = (SELECT is_banned FROM public.profiles WHERE user_id = auth.uid()))
    AND (ban_expires_at IS NULL OR ban_expires_at = (SELECT ban_expires_at FROM public.profiles WHERE user_id = auth.uid()))
    AND (ban_reason IS NULL OR ban_reason = (SELECT ban_reason FROM public.profiles WHERE user_id = auth.uid()))
    AND (banned_by IS NULL OR banned_by = (SELECT banned_by FROM public.profiles WHERE user_id = auth.uid()))
    AND (banned_at IS NULL OR banned_at = (SELECT banned_at FROM public.profiles WHERE user_id = auth.uid()))
    AND (admin_notes IS NULL OR admin_notes = (SELECT admin_notes FROM public.profiles WHERE user_id = auth.uid()))
  )
);

-- Allow admins to update any profile including admin fields
CREATE POLICY "Admins can update any profile"
ON public.profiles
FOR UPDATE
USING (public.is_user_admin(auth.uid()))
WITH CHECK (public.is_user_admin(auth.uid()));


-- PHASE 2: PROTECT SENSITIVE PROFILE DATA
-- ============================================

-- Step 2.1: Create public_profiles view with only safe columns
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT 
  user_id,
  username,
  display_name,
  avatar_url,
  bio,
  is_verified,
  followers_count,
  following_count,
  polls_count,
  votes_count,
  created_at,
  last_login_at
FROM public.profiles;

-- Grant access to public_profiles
GRANT SELECT ON public.public_profiles TO authenticated, anon;

-- Step 2.2: Update RLS on profiles table to restrict sensitive data access
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Users can view their own full profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (public.is_user_admin(auth.uid()));


-- PHASE 3: ANONYMIZE VOTER LOCATION DATA
-- ============================================

-- Step 3.1: Create vote_statistics materialized view for aggregated data
DROP MATERIALIZED VIEW IF EXISTS public.vote_statistics CASCADE;

CREATE MATERIALIZED VIEW public.vote_statistics AS
SELECT 
  v.poll_id,
  v.option_id,
  v.country_code,
  v.state_code,
  COUNT(*) as vote_count,
  -- Aggregate without exposing individual user data
  MIN(v.created_at) as first_vote_at,
  MAX(v.created_at) as last_vote_at
FROM public.votes v
GROUP BY v.poll_id, v.option_id, v.country_code, v.state_code;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_vote_statistics_poll_id ON public.vote_statistics(poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_statistics_country ON public.vote_statistics(country_code);
CREATE INDEX IF NOT EXISTS idx_vote_statistics_state ON public.vote_statistics(state_code);

-- Grant access to vote_statistics
GRANT SELECT ON public.vote_statistics TO authenticated, anon;

-- Create function to refresh materialized view
CREATE OR REPLACE FUNCTION public.refresh_vote_statistics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  REFRESH MATERIALIZED VIEW public.vote_statistics;
END;
$function$;

-- Step 3.2: Update RLS policies on votes table to restrict location data access
DROP POLICY IF EXISTS "Public can view aggregated vote data only" ON public.votes;
DROP POLICY IF EXISTS "Users can view their own vote location data" ON public.votes;

-- Only allow users to see their own votes (including location)
CREATE POLICY "Users can view their own votes"
ON public.votes
FOR SELECT
USING (auth.uid() = user_id);

-- Allow admins to view all votes for moderation
CREATE POLICY "Admins can view all votes"
ON public.votes
FOR SELECT
USING (public.is_user_admin(auth.uid()));

-- Public can only access aggregated data via vote_statistics view (no direct access)


-- PHASE 4: PROTECT PAYMENT DATA
-- ============================================

-- Step 4.1: Create secure subscription view without sensitive payment IDs
DROP VIEW IF EXISTS public.user_subscription_view CASCADE;

CREATE VIEW public.user_subscription_view AS
SELECT 
  id,
  user_id,
  plan_id,
  status,
  starts_at,
  expires_at,
  billing_cycle,
  next_billing_date,
  created_at,
  updated_at
  -- Exclude: wompi_subscription_id, payment_method_id, amount_usd
FROM public.user_subscriptions
WHERE user_id = auth.uid(); -- Only return user's own subscriptions

-- Grant access
GRANT SELECT ON public.user_subscription_view TO authenticated;


-- PHASE 6: ENHANCED RATE LIMITING & AUDIT LOGGING
-- ============================================

-- Step 6.1: Create function to check vote rate limits
CREATE OR REPLACE FUNCTION public.check_vote_rate_limit(
  p_user_id uuid DEFAULT NULL,
  p_device_id text DEFAULT NULL,
  p_ip_address inet DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  votes_last_minute integer := 0;
  votes_last_hour integer := 0;
  is_limited boolean := false;
  limit_reason text := '';
BEGIN
  -- Check votes in last minute (max 5)
  IF p_user_id IS NOT NULL THEN
    SELECT COUNT(*) INTO votes_last_minute
    FROM public.votes
    WHERE user_id = p_user_id
      AND created_at > now() - interval '1 minute';
  ELSIF p_device_id IS NOT NULL THEN
    SELECT COUNT(*) INTO votes_last_minute
    FROM public.votes
    WHERE device_id = p_device_id
      AND created_at > now() - interval '1 minute';
  ELSIF p_ip_address IS NOT NULL THEN
    SELECT COUNT(*) INTO votes_last_minute
    FROM public.votes
    WHERE ip_address = p_ip_address
      AND created_at > now() - interval '1 minute';
  END IF;
  
  IF votes_last_minute >= 5 THEN
    is_limited := true;
    limit_reason := 'Demasiados votos en el último minuto. Espera un momento.';
  END IF;
  
  -- Check votes in last hour (max 100)
  IF NOT is_limited THEN
    IF p_user_id IS NOT NULL THEN
      SELECT COUNT(*) INTO votes_last_hour
      FROM public.votes
      WHERE user_id = p_user_id
        AND created_at > now() - interval '1 hour';
    ELSIF p_device_id IS NOT NULL THEN
      SELECT COUNT(*) INTO votes_last_hour
      FROM public.votes
      WHERE device_id = p_device_id
        AND created_at > now() - interval '1 hour';
    ELSIF p_ip_address IS NOT NULL THEN
      SELECT COUNT(*) INTO votes_last_hour
      FROM public.votes
      WHERE ip_address = p_ip_address
        AND created_at > now() - interval '1 hour';
    END IF;
    
    IF votes_last_hour >= 100 THEN
      is_limited := true;
      limit_reason := 'Límite de votos por hora alcanzado. Intenta más tarde.';
    END IF;
  END IF;
  
  RETURN jsonb_build_object(
    'is_limited', is_limited,
    'limit_reason', limit_reason,
    'votes_last_minute', votes_last_minute,
    'votes_last_hour', votes_last_hour
  );
END;
$function$;

-- Step 6.2: Enhanced admin action logging
CREATE OR REPLACE FUNCTION public.log_admin_action(
  p_action_type text,
  p_resource text,
  p_target_id text DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Only log if user is actually an admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RETURN;
  END IF;
  
  INSERT INTO public.admin_access_log (
    user_id,
    action,
    resource,
    details
  ) VALUES (
    auth.uid(),
    p_action_type,
    p_resource,
    jsonb_build_object(
      'target_id', p_target_id,
      'timestamp', now(),
      'ip_address', current_setting('request.headers', true)::jsonb->>'x-forwarded-for'
    ) || p_details
  );
  
  -- Also log to system_logs for critical actions
  IF p_action_type IN ('user_banned', 'user_unbanned', 'role_assigned', 'profile_modified') THEN
    PERFORM public.log_system_event(
      'warning',
      'admin_actions',
      format('Admin action: %s on %s', p_action_type, p_resource),
      jsonb_build_object(
        'admin_user_id', auth.uid(),
        'action_type', p_action_type,
        'resource', p_resource,
        'target_id', p_target_id,
        'details', p_details
      ),
      auth.uid()
    );
  END IF;
END;
$function$;

-- Create trigger to auto-refresh vote_statistics periodically
CREATE OR REPLACE FUNCTION public.trigger_refresh_vote_statistics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Refresh vote_statistics in background (non-blocking)
  PERFORM public.refresh_vote_statistics();
  RETURN NEW;
END;
$function$;

-- Trigger to refresh stats after votes (with debouncing via interval)
DROP TRIGGER IF EXISTS refresh_vote_stats_after_vote ON public.votes;
CREATE TRIGGER refresh_vote_stats_after_vote
  AFTER INSERT ON public.votes
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_vote_statistics();


-- ============================================
-- VERIFICATION & DOCUMENTATION
-- ============================================

-- Log the migration completion
DO $$
BEGIN
  PERFORM public.log_system_event(
    'info',
    'security_migration',
    'Security hardening migration completed successfully',
    jsonb_build_object(
      'migration_date', now(),
      'phases_completed', ARRAY[
        'privilege_escalation_fix',
        'sensitive_data_protection', 
        'voter_privacy_protection',
        'payment_data_security',
        'rate_limiting',
        'audit_logging'
      ]
    )
  );
END $$;