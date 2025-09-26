-- Add triggers to award points automatically for user actions

-- Trigger for poll creation (award points for first poll and subsequent polls)
CREATE OR REPLACE FUNCTION public.award_poll_creation_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;

-- Trigger for voting (award points for first vote and subsequent votes)
CREATE OR REPLACE FUNCTION public.award_vote_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;

-- Trigger for getting likes on polls (award points to poll creator)
CREATE OR REPLACE FUNCTION public.award_like_received_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;

-- Create triggers
DROP TRIGGER IF EXISTS award_poll_creation_points_trigger ON public.polls;
CREATE TRIGGER award_poll_creation_points_trigger
  AFTER INSERT ON public.polls
  FOR EACH ROW
  EXECUTE FUNCTION public.award_poll_creation_points();

DROP TRIGGER IF EXISTS award_vote_points_trigger ON public.votes;
CREATE TRIGGER award_vote_points_trigger
  AFTER INSERT ON public.votes
  FOR EACH ROW
  EXECUTE FUNCTION public.award_vote_points();

DROP TRIGGER IF EXISTS award_like_received_points_trigger ON public.likes;
CREATE TRIGGER award_like_received_points_trigger
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.award_like_received_points();