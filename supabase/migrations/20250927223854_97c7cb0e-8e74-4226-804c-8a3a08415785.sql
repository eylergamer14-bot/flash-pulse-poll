-- Fix comment count synchronization with triggers

-- First, create trigger function to update comment counts
CREATE OR REPLACE FUNCTION update_comment_counts_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment comment count for the poll
    UPDATE public.polls 
    SET comments_count = comments_count + 1,
        updated_at = now()
    WHERE id = NEW.poll_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement comment count for the poll
    UPDATE public.polls 
    SET comments_count = GREATEST(0, comments_count - 1),
        updated_at = now()
    WHERE id = OLD.poll_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS trigger_comment_count ON public.comments;

-- Create new trigger for comment count updates
CREATE TRIGGER trigger_comment_count
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION update_comment_counts_trigger();

-- Fix existing comment counts by recalculating them
UPDATE public.polls 
SET comments_count = (
  SELECT COALESCE(COUNT(*), 0)
  FROM public.comments
  WHERE comments.poll_id = polls.id
),
updated_at = now();