-- Eliminar función existente y recrear con tipo de retorno correcto
DROP FUNCTION IF EXISTS public.send_message(uuid,text,text,uuid,text);

-- Función para enviar mensajes
CREATE OR REPLACE FUNCTION public.send_message(
  recipient_id UUID,
  message_content TEXT,
  msg_type TEXT DEFAULT 'text',
  poll_ref_id UUID DEFAULT NULL,
  image_ref_url TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  conversation_id UUID;
  message_id UUID;
  sender_id UUID := auth.uid();
BEGIN
  -- Verificar que el usuario esté autenticado
  IF sender_id IS NULL THEN
    RAISE EXCEPTION 'User must be authenticated to send messages';
  END IF;
  
  -- Buscar conversación existente entre los dos usuarios
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE (user1_id = sender_id AND user2_id = recipient_id)
     OR (user1_id = recipient_id AND user2_id = sender_id)
  LIMIT 1;
  
  -- Si no existe conversación, crear una nueva
  IF conversation_id IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id)
    VALUES (sender_id, recipient_id)
    RETURNING id INTO conversation_id;
  END IF;
  
  -- Insertar el mensaje
  INSERT INTO public.messages (
    conversation_id,
    sender_id,
    recipient_id,
    content,
    message_type,
    poll_id,
    image_url
  )
  VALUES (
    conversation_id,
    sender_id,
    recipient_id,
    message_content,
    msg_type,
    poll_ref_id,
    image_ref_url
  )
  RETURNING id INTO message_id;
  
  RETURN message_id;
END;
$$;

-- Función para marcar conversación como leída
CREATE OR REPLACE FUNCTION public.mark_conversation_as_read(
  conversation_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_user_id UUID := auth.uid();
BEGIN
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User must be authenticated';
  END IF;
  
  -- Marcar mensajes como leídos para el usuario actual
  UPDATE public.messages
  SET is_read = true
  WHERE conversation_id = mark_conversation_as_read.conversation_id
    AND recipient_id = current_user_id
    AND is_read = false;
  
  -- Resetear contador de mensajes no leídos para el usuario actual
  UPDATE public.conversations
  SET 
    user1_unread_count = CASE 
      WHEN user1_id = current_user_id THEN 0 
      ELSE user1_unread_count 
    END,
    user2_unread_count = CASE 
      WHEN user2_id = current_user_id THEN 0 
      ELSE user2_unread_count 
    END
  WHERE id = mark_conversation_as_read.conversation_id;
END;
$$;

-- Trigger para notificar nuevos mensajes
CREATE OR REPLACE FUNCTION public.notify_new_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  sender_username TEXT;
  recipient_user RECORD;
BEGIN
  -- Obtener información del remitente
  SELECT username, display_name INTO sender_username
  FROM public.profiles 
  WHERE user_id = NEW.sender_id;
  
  -- Obtener información del destinatario
  SELECT user_id INTO recipient_user
  FROM public.profiles 
  WHERE user_id = NEW.recipient_id;
  
  -- Crear notificación para el destinatario
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    related_user_id,
    is_read,
    created_at
  ) VALUES (
    NEW.recipient_id,
    'message',
    'Nuevo mensaje',
    COALESCE(sender_username, 'Alguien') || ' te ha enviado un mensaje',
    NEW.sender_id,
    false,
    now()
  );
  
  RETURN NEW;
END;
$$;

-- Crear trigger para notificaciones de mensajes
DROP TRIGGER IF EXISTS notify_new_message_trigger ON public.messages;
CREATE TRIGGER notify_new_message_trigger
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_new_message();