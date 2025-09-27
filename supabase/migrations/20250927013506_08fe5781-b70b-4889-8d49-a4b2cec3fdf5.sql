-- Fix security issues by setting search_path for functions
CREATE OR REPLACE FUNCTION public.sync_pro_verification()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Set is_verified = true for active Pro subscribers
  UPDATE public.profiles 
  SET is_verified = true, updated_at = now()
  WHERE user_id IN (
    SELECT us.user_id 
    FROM public.user_subscriptions us
    JOIN public.subscription_plans sp ON us.plan_id = sp.id
    WHERE us.status = 'active' 
      AND (us.expires_at IS NULL OR us.expires_at > now())
      AND sp.name = 'Pro'
  )
  AND is_verified = false;
  
  -- Set is_verified = false for users without active Pro subscription
  UPDATE public.profiles 
  SET is_verified = false, updated_at = now()
  WHERE user_id NOT IN (
    SELECT us.user_id 
    FROM public.user_subscriptions us
    JOIN public.subscription_plans sp ON us.plan_id = sp.id
    WHERE us.status = 'active' 
      AND (us.expires_at IS NULL OR us.expires_at > now())
      AND sp.name = 'Pro'
  )
  AND is_verified = true
  AND NOT is_admin;
END;
$$;

CREATE OR REPLACE FUNCTION public.auto_verify_pro_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  plan_name text;
BEGIN
  -- Get the plan name
  SELECT sp.name INTO plan_name
  FROM public.subscription_plans sp
  WHERE sp.id = NEW.plan_id;
  
  -- If it's a Pro plan and subscription is active, verify the user
  IF plan_name = 'Pro' AND NEW.status = 'active' THEN
    UPDATE public.profiles 
    SET is_verified = true, updated_at = now()
    WHERE user_id = NEW.user_id;
  END IF;
  
  -- If subscription becomes inactive, remove verification (unless admin)
  IF (TG_OP = 'UPDATE' AND OLD.status = 'active' AND NEW.status != 'active') OR 
     (TG_OP = 'DELETE') THEN
    UPDATE public.profiles 
    SET is_verified = false, updated_at = now()
    WHERE user_id = COALESCE(NEW.user_id, OLD.user_id)
      AND NOT is_admin;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;