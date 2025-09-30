-- Add specific foreign key columns to content_reports table
ALTER TABLE public.content_reports 
ADD COLUMN poll_id UUID REFERENCES public.polls(id) ON DELETE CASCADE,
ADD COLUMN comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
ADD COLUMN profile_id UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Migrate existing data to new columns based on content_type
UPDATE public.content_reports 
SET poll_id = content_id::uuid 
WHERE content_type = 'poll' AND content_id IS NOT NULL;

UPDATE public.content_reports 
SET comment_id = content_id::uuid 
WHERE content_type = 'comment' AND content_id IS NOT NULL;

UPDATE public.content_reports 
SET profile_id = content_id::uuid 
WHERE content_type = 'profile' AND content_id IS NOT NULL;

-- Add constraint to ensure only one content reference is set
ALTER TABLE public.content_reports 
ADD CONSTRAINT check_content_reference CHECK (
  (poll_id IS NOT NULL AND comment_id IS NULL AND profile_id IS NULL) OR
  (poll_id IS NULL AND comment_id IS NOT NULL AND profile_id IS NULL) OR
  (poll_id IS NULL AND comment_id IS NULL AND profile_id IS NOT NULL)
);

-- Create trigger function to maintain backward compatibility
CREATE OR REPLACE FUNCTION public.sync_content_reports_references()
RETURNS TRIGGER AS $$
BEGIN
  -- Update content_id and content_type based on specific columns
  IF NEW.poll_id IS NOT NULL THEN
    NEW.content_id := NEW.poll_id::text;
    NEW.content_type := 'poll';
  ELSIF NEW.comment_id IS NOT NULL THEN
    NEW.content_id := NEW.comment_id::text;
    NEW.content_type := 'comment';
  ELSIF NEW.profile_id IS NOT NULL THEN
    NEW.content_id := NEW.profile_id::text;
    NEW.content_type := 'profile';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new inserts
CREATE TRIGGER sync_content_reports_on_insert
BEFORE INSERT ON public.content_reports
FOR EACH ROW
EXECUTE FUNCTION public.sync_content_reports_references();

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_content_reports_poll_id ON public.content_reports(poll_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_comment_id ON public.content_reports(comment_id);
CREATE INDEX IF NOT EXISTS idx_content_reports_profile_id ON public.content_reports(profile_id);