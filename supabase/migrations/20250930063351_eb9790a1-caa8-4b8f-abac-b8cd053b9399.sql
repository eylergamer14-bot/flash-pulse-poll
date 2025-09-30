-- Corregir función notify_admins_new_report para usar estructura correcta de content_reports
-- La tabla content_reports usa poll_id, comment_id, profile_id en lugar de content_type y content_id

CREATE OR REPLACE FUNCTION public.notify_admins_new_report()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  content_type_text TEXT;
  content_id_value UUID;
BEGIN
  -- Determinar tipo de contenido e ID basado en qué campo está presente
  IF NEW.poll_id IS NOT NULL THEN
    content_type_text := 'Poll';
    content_id_value := NEW.poll_id;
  ELSIF NEW.comment_id IS NOT NULL THEN
    content_type_text := 'Comentario';
    content_id_value := NEW.comment_id;
  ELSIF NEW.profile_id IS NOT NULL THEN
    content_type_text := 'Perfil';
    content_id_value := NEW.profile_id;
  ELSE
    content_type_text := 'Desconocido';
    content_id_value := NULL;
  END IF;
  
  -- Crear notificación para admins con los datos correctos
  PERFORM public.create_admin_notification(
    NULL, -- Todos los admins
    'new_report',
    'Nuevo Reporte de Contenido',
    format('Se ha reportado %s. Razón: %s',
           content_type_text,
           COALESCE(NEW.report_reason, 'Sin razón')),
    'high',
    jsonb_build_object(
      'report_id', NEW.id,
      'content_type', content_type_text,
      'content_id', content_id_value,
      'poll_id', NEW.poll_id,
      'comment_id', NEW.comment_id,
      'profile_id', NEW.profile_id,
      'reporter_id', NEW.reporter_id,
      'reported_user_id', NEW.reported_user_id,
      'report_reason', NEW.report_reason,
      'report_description', NEW.report_description
    )
  );
  
  RETURN NEW;
END;
$$;