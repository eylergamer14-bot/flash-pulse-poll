-- Fix the notify_new_follower function to use valid notification type
CREATE OR REPLACE FUNCTION public.notify_new_follower()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  follower_username text;
BEGIN
  -- Get follower username
  SELECT username INTO follower_username
  FROM public.profiles 
  WHERE user_id = NEW.follower_id;
  
  -- Create notification for the user being followed using 'badge' type instead of 'follow'
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_user_id,
    is_read,
    created_at
  ) VALUES (
    NEW.following_id,
    'badge',
    'Nuevo seguidor',
    COALESCE(follower_username, 'Alguien') || ' te está siguiendo',
    NEW.follower_id,
    false,
    now()
  );
  
  RETURN NEW;
END;
$function$;