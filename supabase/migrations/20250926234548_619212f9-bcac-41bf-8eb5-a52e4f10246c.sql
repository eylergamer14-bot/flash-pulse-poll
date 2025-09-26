-- Create system_backups table to track backup operations
CREATE TABLE public.system_backups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_type TEXT NOT NULL CHECK (backup_type IN ('manual', 'automatic', 'scheduled')),
  backup_scope TEXT NOT NULL CHECK (backup_scope IN ('full', 'users', 'polls', 'analytics', 'configuration')),
  file_size_bytes BIGINT,
  records_count INTEGER,
  backup_path TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'expired')),
  error_message TEXT,
  initiated_by UUID,
  scheduled_for TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_backups ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins can manage all backups" 
ON public.system_backups 
FOR ALL 
USING (is_user_admin(auth.uid()))
WITH CHECK (is_user_admin(auth.uid()));

-- Create indexes for performance
CREATE INDEX idx_system_backups_status ON public.system_backups (status);
CREATE INDEX idx_system_backups_type ON public.system_backups (backup_type);
CREATE INDEX idx_system_backups_created_at ON public.system_backups (created_at DESC);
CREATE INDEX idx_system_backups_initiated_by ON public.system_backups (initiated_by);

-- Create backup schedules table
CREATE TABLE public.backup_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  backup_scope TEXT NOT NULL CHECK (backup_scope IN ('full', 'users', 'polls', 'analytics', 'configuration')),
  cron_expression TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  retention_days INTEGER NOT NULL DEFAULT 30,
  last_run_at TIMESTAMP WITH TIME ZONE,
  next_run_at TIMESTAMP WITH TIME ZONE,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for backup schedules
ALTER TABLE public.backup_schedules ENABLE ROW LEVEL SECURITY;

-- Create policies for backup schedules
CREATE POLICY "Admins can manage backup schedules" 
ON public.backup_schedules 
FOR ALL 
USING (is_user_admin(auth.uid()))
WITH CHECK (is_user_admin(auth.uid()));

-- Create function to initiate backup
CREATE OR REPLACE FUNCTION public.initiate_backup(
  p_backup_type TEXT,
  p_backup_scope TEXT,
  p_scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  backup_id UUID;
  current_user_id UUID := auth.uid();
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(current_user_id) THEN
    RAISE EXCEPTION 'Access denied: Only admins can initiate backups';
  END IF;

  -- Insert backup record
  INSERT INTO public.system_backups (
    backup_type, backup_scope, initiated_by, scheduled_for, status
  ) VALUES (
    p_backup_type, p_backup_scope, current_user_id, p_scheduled_for, 
    CASE WHEN p_scheduled_for IS NULL OR p_scheduled_for <= now() THEN 'pending' ELSE 'scheduled' END
  ) RETURNING id INTO backup_id;

  -- Log the backup initiation
  PERFORM public.log_system_event(
    'info',
    'backup_system',
    format('Backup initiated: %s %s backup', p_backup_type, p_backup_scope),
    jsonb_build_object(
      'backup_id', backup_id,
      'backup_type', p_backup_type,
      'backup_scope', p_backup_scope,
      'scheduled_for', p_scheduled_for
    ),
    current_user_id
  );

  RETURN backup_id;
END;
$$;

-- Create function to get backup statistics
CREATE OR REPLACE FUNCTION public.get_backup_statistics()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stats JSONB;
  total_backups INTEGER;
  successful_backups INTEGER;
  failed_backups INTEGER;
  pending_backups INTEGER;
  last_successful_backup TIMESTAMP WITH TIME ZONE;
  total_backup_size BIGINT;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can view backup statistics';
  END IF;

  -- Get backup counts
  SELECT COUNT(*) INTO total_backups FROM public.system_backups;
  SELECT COUNT(*) INTO successful_backups FROM public.system_backups WHERE status = 'completed';
  SELECT COUNT(*) INTO failed_backups FROM public.system_backups WHERE status = 'failed';
  SELECT COUNT(*) INTO pending_backups FROM public.system_backups WHERE status IN ('pending', 'in_progress', 'scheduled');

  -- Get last successful backup
  SELECT MAX(completed_at) INTO last_successful_backup 
  FROM public.system_backups 
  WHERE status = 'completed';

  -- Get total backup size
  SELECT COALESCE(SUM(file_size_bytes), 0) INTO total_backup_size 
  FROM public.system_backups 
  WHERE status = 'completed';

  stats := jsonb_build_object(
    'total_backups', total_backups,
    'successful_backups', successful_backups,
    'failed_backups', failed_backups,
    'pending_backups', pending_backups,
    'success_rate', CASE 
      WHEN total_backups > 0 THEN ROUND((successful_backups::NUMERIC / total_backups::NUMERIC) * 100, 2)
      ELSE 0
    END,
    'last_successful_backup', last_successful_backup,
    'total_backup_size_mb', ROUND(total_backup_size / 1024.0 / 1024.0, 2),
    'generated_at', now()
  );

  RETURN stats;
END;
$$;

-- Create function to export data for compliance
CREATE OR REPLACE FUNCTION public.export_compliance_data(
  p_export_type TEXT,
  p_date_from DATE DEFAULT NULL,
  p_date_to DATE DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  export_data JSONB;
  record_count INTEGER;
BEGIN
  -- Check if user is admin
  IF NOT public.is_user_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Access denied: Only admins can export compliance data';
  END IF;

  -- Set default dates if not provided
  p_date_from := COALESCE(p_date_from, CURRENT_DATE - INTERVAL '30 days');
  p_date_to := COALESCE(p_date_to, CURRENT_DATE);

  -- Export based on type
  CASE p_export_type
    WHEN 'user_activity' THEN
      SELECT jsonb_agg(jsonb_build_object(
        'user_id', v.user_id,
        'vote_count', COUNT(*),
        'first_vote', MIN(v.created_at),
        'last_vote', MAX(v.created_at)
      )), COUNT(DISTINCT v.user_id)
      INTO export_data, record_count
      FROM public.votes v
      WHERE v.created_at::DATE BETWEEN p_date_from AND p_date_to
        AND v.user_id IS NOT NULL
      GROUP BY v.user_id;

    WHEN 'content_reports' THEN
      SELECT jsonb_agg(jsonb_build_object(
        'report_id', cr.id,
        'content_type', cr.content_type,
        'report_reason', cr.report_reason,
        'status', cr.status,
        'created_at', cr.created_at,
        'resolved_at', cr.updated_at
      )), COUNT(*)
      INTO export_data, record_count
      FROM public.content_reports cr
      WHERE cr.created_at::DATE BETWEEN p_date_from AND p_date_to;

    WHEN 'security_events' THEN
      SELECT jsonb_agg(jsonb_build_object(
        'event_id', se.id,
        'event_type', se.event_type,
        'severity', se.severity,
        'description', se.description,
        'created_at', se.created_at
      )), COUNT(*)
      INTO export_data, record_count
      FROM public.security_events se
      WHERE se.created_at::DATE BETWEEN p_date_from AND p_date_to;

    ELSE
      RAISE EXCEPTION 'Invalid export type: %', p_export_type;
  END CASE;

  -- Log the export
  PERFORM public.log_system_event(
    'info',
    'compliance_export',
    format('Compliance data exported: %s from %s to %s', p_export_type, p_date_from, p_date_to),
    jsonb_build_object(
      'export_type', p_export_type,
      'date_from', p_date_from,
      'date_to', p_date_to,
      'record_count', record_count
    ),
    auth.uid()
  );

  RETURN jsonb_build_object(
    'export_type', p_export_type,
    'date_from', p_date_from,
    'date_to', p_date_to,
    'record_count', record_count,
    'data', COALESCE(export_data, '[]'::jsonb),
    'exported_at', now()
  );
END;
$$;