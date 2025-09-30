-- Add foreign key constraints for proper JOIN support

-- Add foreign key from polls.user_id to profiles.user_id
ALTER TABLE public.polls
ADD CONSTRAINT fk_polls_user_id 
FOREIGN KEY (user_id) 
REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;

-- Add foreign key from comments.user_id to profiles.user_id
ALTER TABLE public.comments
ADD CONSTRAINT fk_comments_user_id 
FOREIGN KEY (user_id) 
REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;

-- Add foreign key from comments.poll_id to polls.id
ALTER TABLE public.comments
ADD CONSTRAINT fk_comments_poll_id 
FOREIGN KEY (poll_id) 
REFERENCES public.polls(id) 
ON DELETE CASCADE;