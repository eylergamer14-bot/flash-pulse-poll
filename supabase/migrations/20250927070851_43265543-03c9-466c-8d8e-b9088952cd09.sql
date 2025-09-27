-- Add likes_count to existing comments table
ALTER TABLE public.comments 
ADD COLUMN likes_count INTEGER NOT NULL DEFAULT 0;

-- Create comment_likes table
CREATE TABLE public.comment_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  comment_id UUID NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(comment_id, user_id)
);

-- Enable RLS on comment_likes
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;

-- RLS policies for comment_likes
CREATE POLICY "Comment likes are viewable by everyone"
ON public.comment_likes
FOR SELECT
USING (true);

CREATE POLICY "Users can manage their own comment likes"
ON public.comment_likes
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Function to update comment like counts
CREATE OR REPLACE FUNCTION public.update_comment_like_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increment like count
    UPDATE public.comments 
    SET likes_count = likes_count + 1,
        updated_at = now()
    WHERE id = NEW.comment_id;
    
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrement like count
    UPDATE public.comments 
    SET likes_count = GREATEST(0, likes_count - 1),
        updated_at = now()
    WHERE id = OLD.comment_id;
    
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Trigger to automatically update comment like counts
CREATE TRIGGER update_comment_like_counts_trigger
AFTER INSERT OR DELETE ON public.comment_likes
FOR EACH ROW
EXECUTE FUNCTION public.update_comment_like_counts();

-- Add realtime for comment_likes
ALTER PUBLICATION supabase_realtime ADD TABLE public.comment_likes;