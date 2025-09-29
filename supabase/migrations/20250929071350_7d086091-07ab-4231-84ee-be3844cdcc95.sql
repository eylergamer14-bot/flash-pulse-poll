-- Fix search_path for existing functions that may not have it set properly
CREATE OR REPLACE FUNCTION public.cleanup_expired_typing_indicators()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  DELETE FROM public.typing_indicators 
  WHERE expires_at < now();
END;
$$;

CREATE OR REPLACE FUNCTION public.update_user_presence(target_user_id UUID, new_status TEXT DEFAULT 'online')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.user_presence (user_id, status, last_seen_at, updated_at)
  VALUES (target_user_id, new_status, now(), now())
  ON CONFLICT (user_id) DO UPDATE SET
    status = new_status,
    last_seen_at = now(),
    updated_at = now();
END;
$$;