-- Create triggers to automatically update vote counts
CREATE OR REPLACE FUNCTION public.update_vote_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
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

-- Create triggers to automatically update like counts
CREATE OR REPLACE FUNCTION public.update_like_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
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

-- Create triggers to automatically update comment counts
CREATE OR REPLACE FUNCTION public.update_comment_counts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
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

-- Function to recalculate all existing counts
CREATE OR REPLACE FUNCTION public.recalculate_poll_counts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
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

-- Create the actual triggers
DROP TRIGGER IF EXISTS trigger_update_vote_counts ON public.votes;
CREATE TRIGGER trigger_update_vote_counts
  AFTER INSERT OR DELETE ON public.votes
  FOR EACH ROW EXECUTE FUNCTION public.update_vote_counts();

DROP TRIGGER IF EXISTS trigger_update_like_counts ON public.likes;
CREATE TRIGGER trigger_update_like_counts
  AFTER INSERT OR DELETE ON public.likes
  FOR EACH ROW EXECUTE FUNCTION public.update_like_counts();

DROP TRIGGER IF EXISTS trigger_update_comment_counts ON public.comments;
CREATE TRIGGER trigger_update_comment_counts
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.update_comment_counts();

-- Run the recalculation to fix existing data
SELECT public.recalculate_poll_counts();