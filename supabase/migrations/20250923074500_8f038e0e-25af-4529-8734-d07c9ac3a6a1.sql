-- Create notifications table
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title text NOT NULL,
  message text,
  related_poll_id uuid REFERENCES public.polls(id) ON DELETE CASCADE,
  related_user_id uuid REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policies for notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = user_id);

-- System can create notifications for users
CREATE POLICY "System can create notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (true);

-- Create index for better performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, is_read);

-- Create trigger for updated_at
CREATE TRIGGER update_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to create notification
CREATE OR REPLACE FUNCTION public.create_notification(
  target_user_id uuid,
  notification_type notification_type,
  notification_title text,
  notification_message text DEFAULT NULL,
  poll_id uuid DEFAULT NULL,
  from_user_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  notification_id uuid;
BEGIN
  INSERT INTO public.notifications (
    user_id, type, title, message, related_poll_id, related_user_id
  ) VALUES (
    target_user_id, notification_type, notification_title, 
    notification_message, poll_id, from_user_id
  ) RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$;

-- Create triggers for automatic notifications
CREATE OR REPLACE FUNCTION public.notify_poll_interaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  poll_owner_id uuid;
  poll_title text;
  actor_username text;
BEGIN
  -- Get poll owner and title
  SELECT user_id, title INTO poll_owner_id, poll_title
  FROM public.polls WHERE id = NEW.poll_id;
  
  -- Don't notify if user is acting on their own poll
  IF poll_owner_id = COALESCE(NEW.user_id, auth.uid()) THEN
    RETURN NEW;
  END IF;
  
  -- Get actor username
  SELECT username INTO actor_username
  FROM public.profiles 
  WHERE user_id = COALESCE(NEW.user_id, auth.uid());
  
  -- Create notification based on table
  IF TG_TABLE_NAME = 'votes' THEN
    PERFORM public.create_notification(
      poll_owner_id,
      'poll_vote'::notification_type,
      'Nueva votación en tu encuesta',
      COALESCE(actor_username, 'Alguien') || ' votó en "' || LEFT(poll_title, 50) || '"',
      NEW.poll_id,
      NEW.user_id
    );
  ELSIF TG_TABLE_NAME = 'likes' THEN
    PERFORM public.create_notification(
      poll_owner_id,
      'poll_like'::notification_type,
      'Te dieron like',
      COALESCE(actor_username, 'Alguien') || ' le dio like a "' || LEFT(poll_title, 50) || '"',
      NEW.poll_id,
      NEW.user_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER notify_on_vote
  AFTER INSERT ON public.votes
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_poll_interaction();

CREATE TRIGGER notify_on_like
  AFTER INSERT ON public.likes
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_poll_interaction();