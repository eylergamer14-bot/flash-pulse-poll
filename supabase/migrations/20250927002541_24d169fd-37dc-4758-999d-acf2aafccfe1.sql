-- Continue fixing Function Search Path Mutable issues
-- Update remaining functions to have proper search_path

CREATE OR REPLACE FUNCTION public.recalculate_poll_counts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  -- Update poll_options votes_count
  UPDATE public.poll_options
  SET votes_count = (
    SELECT COALESCE(COUNT(*), 0)
    FROM public.votes
    WHERE votes.option_id = poll_options.id
  );
  
  -- Update polls votes_count, likes_count, comments_count
  UPDATE public.polls
  SET 
    votes_count = (
      SELECT COALESCE(COUNT(*), 0)
      FROM public.votes
      WHERE votes.poll_id = polls.id
    ),
    likes_count = (
      SELECT COALESCE(COUNT(*), 0)
      FROM public.likes
      WHERE likes.poll_id = polls.id
    ),
    comments_count = (
      SELECT COALESCE(COUNT(*), 0)
      FROM public.comments
      WHERE comments.poll_id = polls.id
    ),
    trending_score = GREATEST(0, 
      (SELECT COALESCE(COUNT(*), 0) FROM public.votes WHERE votes.poll_id = polls.id) +
      (SELECT COALESCE(COUNT(*), 0) * 2 FROM public.likes WHERE likes.poll_id = polls.id) +
      (SELECT COALESCE(COUNT(*), 0) * 0.5 FROM public.comments WHERE comments.poll_id = polls.id)
    ),
    updated_at = now();
    
  RAISE NOTICE 'Poll counts recalculated successfully';
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_guest_daily_votes(guest_device_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

CREATE OR REPLACE FUNCTION public.get_current_global_poll()
RETURNS TABLE(id uuid, title text, description text, image_url text, starts_at timestamp with time zone, ends_at timestamp with time zone, vote_count integer, options json)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    gp.id,
    gp.title,
    gp.description,
    gp.image_url,
    gp.starts_at,
    gp.ends_at,
    gp.vote_count,
    (
      SELECT json_agg(
        json_build_object(
          'id', po.id,
          'text', po.text,
          'image_url', po.image_url,
          'vote_count', po.votes_count
        )
      )
      FROM public.poll_options po
      WHERE po.global_poll_id = gp.id
    ) as options
  FROM public.global_polls gp
  WHERE gp.is_active = true
    AND gp.starts_at <= now()
    AND gp.ends_at >= now()
  ORDER BY gp.created_at DESC
  LIMIT 1;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_guest_vote(device_id_param text, poll_id_param uuid, option_id_param uuid, ip_address_param inet DEFAULT NULL::inet, country_code_param text DEFAULT NULL::text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  daily_limit CONSTANT INTEGER := 5;
  votes_today INTEGER;
BEGIN
  SELECT COALESCE(daily_votes, 0) INTO votes_today
  FROM public.guest_devices
  WHERE device_id = device_id_param
    AND last_vote_date = CURRENT_DATE;
  
  IF votes_today >= daily_limit THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Límite diario de votos alcanzado',
      'votes_remaining', 0
    );
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM public.votes
    WHERE global_poll_id = poll_id_param
      AND device_id = device_id_param
  ) THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Ya votaste en esta encuesta'
    );
  END IF;
  
  INSERT INTO public.votes (
    global_poll_id, option_id, device_id, ip_address, country_code
  ) VALUES (
    poll_id_param, option_id_param, device_id_param, 
    ip_address_param, country_code_param
  );
  
  INSERT INTO public.guest_devices (device_id, daily_votes, last_vote_date)
  VALUES (device_id_param, 1, CURRENT_DATE)
  ON CONFLICT (device_id) DO UPDATE SET
    daily_votes = CASE 
      WHEN guest_devices.last_vote_date = CURRENT_DATE 
      THEN guest_devices.daily_votes + 1
      ELSE 1
    END,
    last_vote_date = CURRENT_DATE,
    updated_at = now();
  
  UPDATE public.poll_options 
  SET votes_count = votes_count + 1
  WHERE id = option_id_param;
  
  UPDATE public.global_polls
  SET vote_count = vote_count + 1
  WHERE id = poll_id_param;
  
  SELECT daily_votes INTO votes_today
  FROM public.guest_devices
  WHERE device_id = device_id_param;
  
  RETURN json_build_object(
    'success', true,
    'message', 'Voto registrado exitosamente',
    'votes_remaining', daily_limit - votes_today
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_poll_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles 
    SET polls_created = polls_created + 1,
        updated_at = now()
    WHERE user_id = NEW.user_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles 
    SET polls_created = GREATEST(0, polls_created - 1),
        updated_at = now()
    WHERE user_id = OLD.user_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_or_create_conversation(recipient_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  current_user_id UUID := auth.uid();
  conversation_id UUID;
  user1_id UUID;
  user2_id UUID;
BEGIN
  -- Ensure we have a current user
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Can't message yourself
  IF current_user_id = recipient_id THEN
    RAISE EXCEPTION 'Cannot create conversation with yourself';
  END IF;
  
  -- Order user IDs consistently (smaller UUID first)
  IF current_user_id < recipient_id THEN
    user1_id := current_user_id;
    user2_id := recipient_id;
  ELSE
    user1_id := recipient_id;
    user2_id := current_user_id;
  END IF;
  
  -- Try to find existing conversation
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE (user1_id = user1_id AND user2_id = user2_id)
     OR (user1_id = user2_id AND user2_id = user1_id)
  LIMIT 1;
  
  -- Create new conversation if none exists
  IF conversation_id IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id)
    VALUES (user1_id, user2_id)
    RETURNING id INTO conversation_id;
  END IF;
  
  RETURN conversation_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_conversation_as_read(conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  -- Mark messages as read
  UPDATE public.messages
  SET is_read = true, updated_at = now()
  WHERE conversation_id = mark_conversation_as_read.conversation_id
    AND recipient_id = current_user_id
    AND is_read = false;
  
  -- Reset unread count for current user
  UPDATE public.conversations
  SET 
    user1_unread_count = CASE 
      WHEN user1_id = current_user_id THEN 0
      ELSE user1_unread_count
    END,
    user2_unread_count = CASE 
      WHEN user2_id = current_user_id THEN 0
      ELSE user2_unread_count
    END,
    updated_at = now()
  WHERE id = mark_conversation_as_read.conversation_id;
END;
$function$;

-- Enable leaked password protection in Supabase Auth
-- This needs to be done at the project level via the Supabase dashboard
-- Users need to go to Authentication > Settings and enable "Leaked Password Protection"