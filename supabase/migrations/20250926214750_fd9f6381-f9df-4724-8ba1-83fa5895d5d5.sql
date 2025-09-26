-- Function to create follow notification
CREATE OR REPLACE FUNCTION public.notify_new_follower()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  follower_username text;
BEGIN
  -- Get follower username
  SELECT username INTO follower_username
  FROM public.profiles 
  WHERE user_id = NEW.follower_id;
  
  -- Create notification for the user being followed
  PERFORM public.create_notification(
    NEW.following_id,
    'follow'::notification_type,
    'Nuevo seguidor',
    COALESCE(follower_username, 'Alguien') || ' te está siguiendo',
    NULL,
    NEW.follower_id
  );
  
  RETURN NEW;
END;
$$;

-- Trigger for new followers
CREATE TRIGGER notify_new_follower_trigger
  AFTER INSERT ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_follower();