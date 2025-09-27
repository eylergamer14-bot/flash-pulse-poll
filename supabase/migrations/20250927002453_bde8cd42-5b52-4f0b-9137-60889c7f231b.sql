-- Fix Function Search Path Mutable issues
-- Update all existing functions to have proper search_path

CREATE OR REPLACE FUNCTION public.update_follow_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment following count for follower
    UPDATE public.profiles 
    SET following_count = following_count + 1,
        updated_at = now()
    WHERE user_id = NEW.follower_id;
    
    -- Increment followers count for followed user
    UPDATE public.profiles 
    SET followers_count = followers_count + 1,
        updated_at = now()
    WHERE user_id = NEW.following_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement following count for follower
    UPDATE public.profiles 
    SET following_count = GREATEST(0, following_count - 1),
        updated_at = now()
    WHERE user_id = OLD.follower_id;
    
    -- Decrement followers count for followed user
    UPDATE public.profiles 
    SET followers_count = GREATEST(0, followers_count - 1),
        updated_at = now()
    WHERE user_id = OLD.following_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_new_follower()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.award_points_and_achievements(target_user_id uuid, action_type text, points_to_award integer DEFAULT 0)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  current_points INTEGER;
  new_total INTEGER;
  new_level INTEGER;
BEGIN
  -- Insert or update user points
  INSERT INTO public.user_points (user_id, total_points, daily_points)
  VALUES (target_user_id, points_to_award, points_to_award)
  ON CONFLICT (user_id) DO UPDATE SET
    total_points = user_points.total_points + points_to_award,
    daily_points = CASE 
      WHEN user_points.last_daily_reset = CURRENT_DATE 
      THEN user_points.daily_points + points_to_award
      ELSE points_to_award
    END,
    last_daily_reset = CURRENT_DATE,
    updated_at = now();
  
  -- Get updated points
  SELECT total_points INTO current_points
  FROM public.user_points
  WHERE user_id = target_user_id;
  
  -- Calculate level (every 100 points = new level)
  new_level := (current_points / 100) + 1;
  
  -- Update level
  UPDATE public.user_points
  SET 
    level_number = new_level,
    points_to_next_level = (new_level * 100) - current_points
  WHERE user_id = target_user_id;
  
  -- Award achievements based on action
  IF action_type = 'first_poll' AND NOT EXISTS (
    SELECT 1 FROM public.user_achievements 
    WHERE user_id = target_user_id AND achievement_type = 'first_poll'
  ) THEN
    INSERT INTO public.user_achievements (user_id, achievement_type, title, description, points_awarded)
    VALUES (target_user_id, 'first_poll', 'Primera Encuesta', 'Has creado tu primera encuesta', 10);
  END IF;
  
  IF action_type = 'first_vote' AND NOT EXISTS (
    SELECT 1 FROM public.user_achievements 
    WHERE user_id = target_user_id AND achievement_type = 'first_vote'
  ) THEN
    INSERT INTO public.user_achievements (user_id, achievement_type, title, description, points_awarded)
    VALUES (target_user_id, 'first_vote', 'Primer Voto', 'Has votado en tu primera encuesta', 5);
  END IF;
  
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_poll_creation_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  -- Award 10 points for creating a poll
  PERFORM public.award_points_and_achievements(NEW.user_id, 'poll_created', 10);
  
  -- Check if it's their first poll
  IF NOT EXISTS (
    SELECT 1 FROM public.polls 
    WHERE user_id = NEW.user_id AND id != NEW.id
  ) THEN
    PERFORM public.award_points_and_achievements(NEW.user_id, 'first_poll', 5);
  END IF;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_vote_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  -- Only award points for authenticated users
  IF NEW.user_id IS NOT NULL THEN
    -- Award 2 points for voting
    PERFORM public.award_points_and_achievements(NEW.user_id, 'vote_cast', 2);
    
    -- Check if it's their first vote
    IF NOT EXISTS (
      SELECT 1 FROM public.votes 
      WHERE user_id = NEW.user_id AND id != NEW.id
    ) THEN
      PERFORM public.award_points_and_achievements(NEW.user_id, 'first_vote', 3);
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_like_received_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  poll_creator_id UUID;
BEGIN
  -- Get the poll creator
  SELECT user_id INTO poll_creator_id
  FROM public.polls
  WHERE id = NEW.poll_id;
  
  -- Award 3 points to poll creator for receiving a like
  IF poll_creator_id IS NOT NULL THEN
    PERFORM public.award_points_and_achievements(poll_creator_id, 'like_received', 3);
  END IF;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_vote_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment vote count for the option
    UPDATE public.poll_options 
    SET votes_count = votes_count + 1
    WHERE id = NEW.option_id;
    
    -- Increment vote count for the poll and update trending score
    UPDATE public.polls 
    SET votes_count = votes_count + 1,
        trending_score = trending_score + 1.0,
        updated_at = now()
    WHERE id = NEW.poll_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement vote count for the option
    UPDATE public.poll_options 
    SET votes_count = GREATEST(0, votes_count - 1)
    WHERE id = OLD.option_id;
    
    -- Decrement vote count for the poll
    UPDATE public.polls 
    SET votes_count = GREATEST(0, votes_count - 1),
        trending_score = GREATEST(0, trending_score - 1.0),
        updated_at = now()
    WHERE id = OLD.poll_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_like_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment like count for the poll and boost trending score
    UPDATE public.polls 
    SET likes_count = likes_count + 1,
        trending_score = trending_score + 2.0,
        updated_at = now()
    WHERE id = NEW.poll_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement like count for the poll
    UPDATE public.polls 
    SET likes_count = GREATEST(0, likes_count - 1),
        trending_score = GREATEST(0, trending_score - 2.0),
        updated_at = now()
    WHERE id = OLD.poll_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_comment_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment comment count for the poll
    UPDATE public.polls 
    SET comments_count = comments_count + 1,
        trending_score = trending_score + 0.5,
        updated_at = now()
    WHERE id = NEW.poll_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement comment count for the poll
    UPDATE public.polls 
    SET comments_count = GREATEST(0, comments_count - 1),
        trending_score = GREATEST(0, trending_score - 0.5),
        updated_at = now()
    WHERE id = OLD.poll_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;