-- Create chat rooms table for public chats linked to polls
CREATE TABLE public.chat_rooms (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  max_participants INTEGER DEFAULT 100,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create chat messages table for real-time chat
CREATE TABLE public.chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  chat_room_id UUID NOT NULL,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  reply_to_id UUID,
  is_edited BOOLEAN NOT NULL DEFAULT false,
  edited_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_rooms
CREATE POLICY "Chat rooms are viewable by everyone" 
ON public.chat_rooms FOR SELECT 
USING (true);

CREATE POLICY "Users can create chat rooms for their polls" 
ON public.chat_rooms FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own chat rooms" 
ON public.chat_rooms FOR UPDATE 
USING (auth.uid() = created_by);

-- RLS Policies for chat_messages  
CREATE POLICY "Chat messages are viewable by everyone" 
ON public.chat_messages FOR SELECT 
USING (true);

CREATE POLICY "Users can create chat messages" 
ON public.chat_messages FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own messages" 
ON public.chat_messages FOR UPDATE 
USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_chat_rooms_poll_id ON public.chat_rooms(poll_id);
CREATE INDEX idx_chat_messages_chat_room_id ON public.chat_messages(chat_room_id);
CREATE INDEX idx_chat_messages_created_at ON public.chat_messages(created_at);

-- Add foreign key constraints
ALTER TABLE public.chat_rooms 
ADD CONSTRAINT fk_chat_rooms_poll_id 
FOREIGN KEY (poll_id) REFERENCES public.polls(id) ON DELETE CASCADE;

ALTER TABLE public.chat_messages 
ADD CONSTRAINT fk_chat_messages_chat_room_id 
FOREIGN KEY (chat_room_id) REFERENCES public.chat_rooms(id) ON DELETE CASCADE;

-- Enable realtime for chat messages
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- Function to automatically create a chat room when a poll is created
CREATE OR REPLACE FUNCTION public.create_chat_room_for_poll()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.chat_rooms (poll_id, name, description, created_by)
  VALUES (
    NEW.id,
    'Chat: ' || NEW.title,
    'Discute sobre esta encuesta',
    NEW.user_id
  );
  RETURN NEW;
END;
$$;

-- Trigger to create chat room when poll is created
CREATE TRIGGER create_chat_room_on_poll_creation
  AFTER INSERT ON public.polls
  FOR EACH ROW
  EXECUTE FUNCTION public.create_chat_room_for_poll();