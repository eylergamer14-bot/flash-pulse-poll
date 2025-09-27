-- Create admin notifications table
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  read_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Admins can view their own notifications"
ON public.admin_notifications
FOR SELECT
USING (
  is_user_admin(auth.uid()) AND 
  (admin_user_id = auth.uid() OR admin_user_id IS NULL)
);

CREATE POLICY "System can create admin notifications"
ON public.admin_notifications
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins can update their own notifications"
ON public.admin_notifications
FOR UPDATE
USING (
  is_user_admin(auth.uid()) AND 
  admin_user_id = auth.uid()
);

-- Create indexes for performance
CREATE INDEX idx_admin_notifications_user_id ON public.admin_notifications(admin_user_id);
CREATE INDEX idx_admin_notifications_created_at ON public.admin_notifications(created_at DESC);
CREATE INDEX idx_admin_notifications_priority ON public.admin_notifications(priority);
CREATE INDEX idx_admin_notifications_read ON public.admin_notifications(is_read, created_at DESC);

-- Function to create admin notifications
CREATE OR REPLACE FUNCTION public.create_admin_notification(
  p_admin_user_id UUID DEFAULT NULL,
  p_notification_type TEXT DEFAULT 'system',
  p_title TEXT DEFAULT 'System Notification',
  p_message TEXT DEFAULT '',
  p_priority TEXT DEFAULT 'medium',
  p_metadata JSONB DEFAULT '{}',
  p_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  notification_id UUID;
  admin_user RECORD;
BEGIN
  -- If no specific admin provided, notify all admins
  IF p_admin_user_id IS NULL THEN
    FOR admin_user IN 
      SELECT user_id 
      FROM public.profiles 
      WHERE is_admin = true
    LOOP
      INSERT INTO public.admin_notifications (
        admin_user_id, notification_type, title, message, priority, metadata, expires_at
      ) VALUES (
        admin_user.user_id, p_notification_type, p_title, p_message, p_priority, p_metadata, p_expires_at
      );
    END LOOP;
    
    -- Return a dummy ID for bulk notifications
    RETURN gen_random_uuid();
  ELSE
    -- Create notification for specific admin
    INSERT INTO public.admin_notifications (
      admin_user_id, notification_type, title, message, priority, metadata, expires_at
    ) VALUES (
      p_admin_user_id, p_notification_type, p_title, p_message, p_priority, p_metadata, p_expires_at
    ) RETURNING id INTO notification_id;
    
    RETURN notification_id;
  END IF;
END;
$$;

-- Function to automatically notify admins about new users
CREATE OR REPLACE FUNCTION public.notify_admins_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_email TEXT;
BEGIN
  -- Get user email from auth.users if available
  SELECT email INTO user_email
  FROM auth.users
  WHERE id = NEW.user_id;
  
  -- Create admin notification
  PERFORM public.create_admin_notification(
    NULL, -- All admins
    'new_user',
    'Nuevo Usuario Registrado',
    format('Un nuevo usuario se ha registrado: %s (%s)', 
           COALESCE(NEW.username, 'Usuario'), 
           COALESCE(user_email, 'Email no disponible')),
    'low',
    jsonb_build_object(
      'user_id', NEW.user_id,
      'username', NEW.username,
      'email', user_email,
      'created_at', NEW.created_at
    )
  );
  
  RETURN NEW;
END;
$$;

-- Function to notify admins about banned users
CREATE OR REPLACE FUNCTION public.notify_admins_user_banned()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only notify when user is being banned (not unbanned)
  IF NEW.is_banned = true AND (OLD.is_banned IS NULL OR OLD.is_banned = false) THEN
    PERFORM public.create_admin_notification(
      NULL, -- All admins
      'user_banned',
      'Usuario Baneado',
      format('Usuario %s ha sido baneado. Razón: %s', 
             COALESCE(NEW.username, 'Usuario desconocido'),
             COALESCE(NEW.ban_reason, 'Sin razón especificada')),
      'medium',
      jsonb_build_object(
        'user_id', NEW.user_id,
        'username', NEW.username,
        'ban_reason', NEW.ban_reason,
        'ban_expires_at', NEW.ban_expires_at,
        'banned_by', NEW.banned_by
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Function to notify admins about new reports
CREATE OR REPLACE FUNCTION public.notify_admins_new_report()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.create_admin_notification(
    NULL, -- All admins
    'new_report',
    'Nuevo Reporte de Contenido',
    format('Se ha reportado contenido por %s. Tipo: %s, Razón: %s',
           COALESCE(NEW.content_type, 'Desconocido'),
           COALESCE(NEW.report_reason, 'Sin razón'),
           COALESCE(NEW.report_description, 'Sin descripción')),
    'high',
    jsonb_build_object(
      'report_id', NEW.id,
      'content_type', NEW.content_type,
      'content_id', NEW.content_id,
      'reporter_id', NEW.reporter_id,
      'report_reason', NEW.report_reason
    )
  );
  
  RETURN NEW;
END;
$$;

-- Function to notify admins about system alerts
CREATE OR REPLACE FUNCTION public.notify_admins_system_alert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only notify for high/critical alerts
  IF NEW.severity IN ('high', 'critical') THEN
    PERFORM public.create_admin_notification(
      NULL, -- All admins
      'system_alert',
      format('Alerta del Sistema - %s', NEW.severity),
      format('%s: %s', NEW.title, COALESCE(NEW.description, 'Sin descripción')),
      CASE 
        WHEN NEW.severity = 'critical' THEN 'critical'
        ELSE 'high'
      END,
      jsonb_build_object(
        'alert_id', NEW.id,
        'alert_type', NEW.alert_type,
        'severity', NEW.severity,
        'metric_id', NEW.metric_id
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_notify_admins_new_user ON public.profiles;
CREATE TRIGGER trigger_notify_admins_new_user
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admins_new_user();

DROP TRIGGER IF EXISTS trigger_notify_admins_user_banned ON public.profiles;
CREATE TRIGGER trigger_notify_admins_user_banned
  AFTER UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admins_user_banned();

DROP TRIGGER IF EXISTS trigger_notify_admins_new_report ON public.content_reports;
CREATE TRIGGER trigger_notify_admins_new_report
  AFTER INSERT ON public.content_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admins_new_report();

DROP TRIGGER IF EXISTS trigger_notify_admins_system_alert ON public.system_alerts;
CREATE TRIGGER trigger_notify_admins_system_alert
  AFTER INSERT ON public.system_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_admins_system_alert();

-- Function to mark notifications as read
CREATE OR REPLACE FUNCTION public.mark_admin_notification_read(p_notification_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.admin_notifications
  SET is_read = true, read_at = now()
  WHERE id = p_notification_id 
    AND admin_user_id = auth.uid()
    AND is_user_admin(auth.uid());
  
  RETURN FOUND;
END;
$$;

-- Function to mark all admin notifications as read
CREATE OR REPLACE FUNCTION public.mark_all_admin_notifications_read()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE public.admin_notifications
  SET is_read = true, read_at = now()
  WHERE admin_user_id = auth.uid()
    AND is_read = false
    AND is_user_admin(auth.uid());
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

-- Function to get admin notification stats
CREATE OR REPLACE FUNCTION public.get_admin_notification_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stats JSONB;
  current_user_id UUID := auth.uid();
BEGIN
  -- Check if user is admin
  IF NOT is_user_admin(current_user_id) THEN
    RETURN jsonb_build_object('error', 'Access denied');
  END IF;
  
  SELECT jsonb_build_object(
    'total', COUNT(*),
    'unread', COUNT(*) FILTER (WHERE is_read = false),
    'critical', COUNT(*) FILTER (WHERE priority = 'critical' AND is_read = false),
    'high', COUNT(*) FILTER (WHERE priority = 'high' AND is_read = false),
    'medium', COUNT(*) FILTER (WHERE priority = 'medium' AND is_read = false),
    'low', COUNT(*) FILTER (WHERE priority = 'low' AND is_read = false),
    'today', COUNT(*) FILTER (WHERE created_at::date = CURRENT_DATE),
    'this_week', COUNT(*) FILTER (WHERE created_at >= CURRENT_DATE - INTERVAL '7 days')
  ) INTO stats
  FROM public.admin_notifications
  WHERE admin_user_id = current_user_id
    AND (expires_at IS NULL OR expires_at > now());
  
  RETURN stats;
END;
$$;