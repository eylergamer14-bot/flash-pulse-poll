-- Create conversations table
CREATE TABLE public.conversations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message_id UUID,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  user1_unread_count INTEGER NOT NULL DEFAULT 0,
  user2_unread_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user1_id, user2_id),
  CHECK (user1_id != user2_id)
);

-- Create messages table
CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  poll_id UUID REFERENCES public.polls(id),
  image_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on both tables
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for conversations
CREATE POLICY "Users can view conversations they participate in"
ON public.conversations FOR SELECT
USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can update conversations they participate in"
ON public.conversations FOR UPDATE
USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- RLS policies for messages
CREATE POLICY "Users can view messages in their conversations"
ON public.messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = recipient_id);

CREATE POLICY "Users can insert messages they send"
ON public.messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update their own messages"
ON public.messages FOR UPDATE
USING (auth.uid() = sender_id);

-- Function to get or create a conversation between two users
CREATE OR REPLACE FUNCTION public.get_or_create_conversation(recipient_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
  conversation_id UUID;
  user1_id UUID;
  user2_id UUID;
BEGIN
  -- Ensure we have a current user
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  
  -- Can't message yourself
  IF current_user_id = recipient_id THEN
    RAISE EXCEPTION 'Cannot create conversation with yourself';
  END IF;
  
  -- Order user IDs consistently (smaller UUID first)
  IF current_user_id < recipient_id THEN
    user1_id := current_user_id;
    user2_id := recipient_id;
  ELSE
    user1_id := recipient_id;
    user2_id := current_user_id;
  END IF;
  
  -- Try to find existing conversation
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE (user1_id = user1_id AND user2_id = user2_id)
     OR (user1_id = user2_id AND user2_id = user1_id)
  LIMIT 1;
  
  -- Create new conversation if none exists
  IF conversation_id IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id)
    VALUES (user1_id, user2_id)
    RETURNING id INTO conversation_id;
  END IF;
  
  RETURN conversation_id;
END;
$$;

-- Function to send a message
CREATE OR REPLACE FUNCTION public.send_message(
  recipient_id UUID,
  message_content TEXT,
  msg_type TEXT DEFAULT 'text',
  poll_ref_id UUID DEFAULT NULL,
  image_ref_url TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_id UUID := auth.uid();
  conversation_id UUID;
  message_id UUID;
  result JSON;
BEGIN
  -- Get or create conversation
  conversation_id := public.get_or_create_conversation(recipient_id);
  
  -- Insert message
  INSERT INTO public.messages (
    conversation_id, sender_id, recipient_id, content, message_type, poll_id, image_url
  )
  VALUES (
    conversation_id, sender_id, recipient_id, message_content, msg_type, poll_ref_id, image_ref_url
  )
  RETURNING id INTO message_id;
  
  -- Update conversation
  UPDATE public.conversations
  SET 
    last_message_id = message_id,
    last_message_at = now(),
    user1_unread_count = CASE 
      WHEN user1_id = recipient_id THEN user1_unread_count + 1
      ELSE user1_unread_count
    END,
    user2_unread_count = CASE 
      WHEN user2_id = recipient_id THEN user2_unread_count + 1
      ELSE user2_unread_count
    END,
    updated_at = now()
  WHERE id = conversation_id;
  
  result := json_build_object(
    'success', true,
    'message_id', message_id,
    'conversation_id', conversation_id
  );
  
  RETURN result;
END;
$$;

-- Function to mark messages as read
CREATE OR REPLACE FUNCTION public.mark_conversation_as_read(conversation_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  -- Mark messages as read
  UPDATE public.messages
  SET is_read = true, updated_at = now()
  WHERE conversation_id = mark_conversation_as_read.conversation_id
    AND recipient_id = current_user_id
    AND is_read = false;
  
  -- Reset unread count for current user
  UPDATE public.conversations
  SET 
    user1_unread_count = CASE 
      WHEN user1_id = current_user_id THEN 0
      ELSE user1_unread_count
    END,
    user2_unread_count = CASE 
      WHEN user2_id = current_user_id THEN 0
      ELSE user2_unread_count
    END,
    updated_at = now()
  WHERE id = mark_conversation_as_read.conversation_id;
END;
$$;

-- Triggers for automatic timestamp updates
CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger to update conversation when new message is added
CREATE OR REPLACE FUNCTION public.update_conversation_last_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update the conversation with the latest message info
  UPDATE public.conversations
  SET 
    last_message_id = NEW.id,
    last_message_at = NEW.created_at,
    updated_at = now()
  WHERE id = NEW.conversation_id;

  -- Update unread count for the receiver
  UPDATE public.conversations
  SET 
    user1_unread_count = CASE 
      WHEN user1_id != NEW.sender_id THEN user1_unread_count + 1
      ELSE user1_unread_count
    END,
    user2_unread_count = CASE 
      WHEN user2_id != NEW.sender_id THEN user2_unread_count + 1
      ELSE user2_unread_count
    END
  WHERE id = NEW.conversation_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER update_conversation_on_new_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_conversation_last_message();