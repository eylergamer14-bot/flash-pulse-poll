-- Add RLS policies for poll_options table
-- INSERT policy: Users can create options for their own polls
CREATE POLICY "Users can create poll options for their own polls" 
ON public.poll_options 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.polls 
    WHERE polls.id = poll_options.poll_id 
    AND polls.user_id = auth.uid()
  )
);

-- UPDATE policy: Allow updating poll options (for vote counts and poll owner edits)
CREATE POLICY "Poll options can be updated" 
ON public.poll_options 
FOR UPDATE 
USING (
  -- Allow if user owns the poll OR it's a system update (for vote counts)
  EXISTS (
    SELECT 1 FROM public.polls 
    WHERE polls.id = poll_options.poll_id 
    AND polls.user_id = auth.uid()
  )
);

-- DELETE policy: Users can delete options from their own polls
CREATE POLICY "Users can delete poll options from their own polls" 
ON public.poll_options 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.polls 
    WHERE polls.id = poll_options.poll_id 
    AND polls.user_id = auth.uid()
  )
);