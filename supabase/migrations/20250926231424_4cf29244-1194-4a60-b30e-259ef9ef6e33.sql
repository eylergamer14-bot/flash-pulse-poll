-- Add ban fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS ban_expires_at timestamp with time zone DEFAULT NULL,
ADD COLUMN IF NOT EXISTS ban_reason text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS banned_by uuid DEFAULT NULL,
ADD COLUMN IF NOT EXISTS banned_at timestamp with time zone DEFAULT NULL;

-- Create function to ban a user
CREATE OR REPLACE FUNCTION public.ban_user(
  target_user_id uuid,
  ban_duration text DEFAULT 'temporary',
  ban_reason text DEFAULT 'Banned by admin'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  ban_expires timestamp with time zone;
  admin_user_id uuid;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can ban users';
  END IF;
  
  admin_user_id := auth.uid();
  
  -- Calculate ban expiration
  IF ban_duration = 'temporary' THEN
    ban_expires := now() + INTERVAL '24 hours';
  ELSIF ban_duration = 'permanent' THEN
    ban_expires := NULL;
  ELSE
    RAISE EXCEPTION 'Invalid ban duration. Use "temporary" or "permanent"';
  END IF;
  
  -- Update user profile
  UPDATE public.profiles 
  SET 
    is_banned = true,
    ban_expires_at = ban_expires,
    ban_reason = ban_user.ban_reason,
    banned_by = admin_user_id,
    banned_at = now(),
    updated_at = now()
  WHERE user_id = target_user_id;
  
  -- Log the action
  INSERT INTO public.admin_access_log (user_id, action, resource, details)
  VALUES (
    admin_user_id, 
    'user_banned', 
    'user_management',
    jsonb_build_object(
      'target_user_id', target_user_id,
      'ban_duration', ban_duration,
      'ban_reason', ban_user.ban_reason,
      'ban_expires_at', ban_expires
    )
  );
END;
$$;

-- Create function to unban a user
CREATE OR REPLACE FUNCTION public.unban_user(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can unban users';
  END IF;
  
  admin_user_id := auth.uid();
  
  -- Update user profile
  UPDATE public.profiles 
  SET 
    is_banned = false,
    ban_expires_at = NULL,
    ban_reason = NULL,
    banned_by = NULL,
    banned_at = NULL,
    updated_at = now()
  WHERE user_id = target_user_id;
  
  -- Log the action
  INSERT INTO public.admin_access_log (user_id, action, resource, details)
  VALUES (
    admin_user_id, 
    'user_unbanned', 
    'user_management',
    jsonb_build_object('target_user_id', target_user_id)
  );
END;
$$;

-- Create admin access log table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.admin_access_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action text NOT NULL,
  resource text NOT NULL,
  details jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS on admin access log
ALTER TABLE public.admin_access_log ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access log
CREATE POLICY "Admins can view access logs"
ON public.admin_access_log
FOR SELECT
USING (public.is_user_admin(auth.uid()));

-- Create policy for system to insert access logs
CREATE POLICY "System can insert access logs"
ON public.admin_access_log
FOR INSERT
WITH CHECK (true);

-- Create function to check if user is currently banned
CREATE OR REPLACE FUNCTION public.is_user_banned(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  user_banned boolean;
  ban_expires timestamp with time zone;
BEGIN
  SELECT is_banned, ban_expires_at 
  INTO user_banned, ban_expires
  FROM public.profiles
  WHERE user_id = check_user_id;
  
  -- If not banned, return false
  IF NOT COALESCE(user_banned, false) THEN
    RETURN false;
  END IF;
  
  -- If permanent ban (no expiration), return true
  IF ban_expires IS NULL THEN
    RETURN true;
  END IF;
  
  -- If temporary ban expired, unban automatically
  IF ban_expires <= now() THEN
    UPDATE public.profiles
    SET is_banned = false, ban_expires_at = NULL, ban_reason = NULL
    WHERE user_id = check_user_id;
    RETURN false;
  END IF;
  
  -- Still banned
  RETURN true;
END;
$$;