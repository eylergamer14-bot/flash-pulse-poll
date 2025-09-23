-- Create foreign key relationship between polls.user_id and profiles.user_id
-- This will allow PostgREST to automatically resolve JOINs

-- First, ensure all existing polls have valid user_id references in profiles
-- Update any orphaned polls to reference the admin user if needed
UPDATE public.polls 
SET user_id = 'b213edfc-b3b2-413f-9b00-48f5c014abb8'
WHERE user_id NOT IN (SELECT user_id FROM public.profiles);

-- Now add the foreign key constraint
ALTER TABLE public.polls 
ADD CONSTRAINT polls_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;