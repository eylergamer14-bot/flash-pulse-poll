-- Fix the notify_poll_interaction function to use correct enum values
CREATE OR REPLACE FUNCTION public.notify_poll_interaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  poll_owner_id uuid;
  poll_title text;
  actor_username text;
BEGIN
  -- Get poll owner and title
  SELECT user_id, title INTO poll_owner_id, poll_title
  FROM public.polls WHERE id = NEW.poll_id;
  
  -- Don't notify if user is acting on their own poll
  IF poll_owner_id = COALESCE(NEW.user_id, auth.uid()) THEN
    RETURN NEW;
  END IF;
  
  -- Get actor username
  SELECT username INTO actor_username
  FROM public.profiles 
  WHERE user_id = COALESCE(NEW.user_id, auth.uid());
  
  -- Create notification based on table
  IF TG_TABLE_NAME = 'votes' THEN
    PERFORM public.create_notification(
      poll_owner_id,
      'vote'::notification_type,
      'Nueva votación en tu encuesta',
      COALESCE(actor_username, 'Alguien') || ' votó en "' || LEFT(poll_title, 50) || '"',
      NEW.poll_id,
      NEW.user_id
    );
  ELSIF TG_TABLE_NAME = 'likes' THEN
    PERFORM public.create_notification(
      poll_owner_id,
      'like'::notification_type,
      'Te dieron like',
      COALESCE(actor_username, 'Alguien') || ' le dio like a "' || LEFT(poll_title, 50) || '"',
      NEW.poll_id,
      NEW.user_id
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create a proper function to check guest daily votes
CREATE OR REPLACE FUNCTION public.check_guest_daily_votes(guest_device_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
    daily_limit constant integer := 10;
    votes_today integer := 0;
    result json;
BEGIN
    -- Return error if no device_id provided
    IF guest_device_id IS NULL OR guest_device_id = '' THEN
        RETURN json_build_object(
            'can_vote', false,
            'votes_used', 0,
            'votes_remaining', 0,
            'daily_limit', daily_limit,
            'message', 'Device ID is required'
        );
    END IF;
    
    -- Count votes for this device today from the votes table
    SELECT COUNT(*)::integer INTO votes_today
    FROM public.votes
    WHERE device_id = guest_device_id
    AND DATE(created_at) = CURRENT_DATE;
    
    result := json_build_object(
        'can_vote', votes_today < daily_limit,
        'votes_used', votes_today,
        'votes_remaining', greatest(0, daily_limit - votes_today),
        'daily_limit', daily_limit
    );
    
    RETURN result;
END;
$function$;