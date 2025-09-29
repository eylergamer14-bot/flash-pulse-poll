-- Grant INSERT permission on conversations table for authenticated users
CREATE POLICY "Users can create conversations"
ON public.conversations 
FOR INSERT 
WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);