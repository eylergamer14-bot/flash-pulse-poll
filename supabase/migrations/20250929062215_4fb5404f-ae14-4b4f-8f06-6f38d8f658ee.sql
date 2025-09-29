-- Create the missing mark_conversation_as_read RPC function
CREATE OR REPLACE FUNCTION public.mark_conversation_as_read(conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  current_user_id uuid := auth.uid();
BEGIN
  -- Check if user is authenticated
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User must be authenticated to mark conversation as read';
  END IF;

  -- Reset unread count for current user only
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
  WHERE id = conversation_id
    AND (user1_id = current_user_id OR user2_id = current_user_id);
    
  -- Check if conversation exists and user has access
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversation not found or access denied';
  END IF;
END;
$function$